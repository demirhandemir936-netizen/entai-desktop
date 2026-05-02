import { safeFetchJson } from "@/lib/fetch-with-timeout";
import { GeneralSearchHit, SourceLink, VisualResource } from "@/types/search";

const WIKIPEDIA_REST_BASE = "https://en.wikipedia.org/api/rest_v1/page/summary/";
const WIKIPEDIA_ACTION_BASE = "https://en.wikipedia.org/w/api.php";

interface WikipediaSummaryResponse {
  title?: string;
  extract?: string;
  description?: string;
  content_urls?: {
    desktop?: {
      page?: string;
    };
  };
  thumbnail?: {
    source?: string;
  };
  originalimage?: {
    source?: string;
  };
}

interface WikipediaSearchItem {
  title: string;
}

interface WikipediaSearchResponse {
  query?: {
    search?: WikipediaSearchItem[];
  };
}

interface WikipediaPageInfo {
  fullurl?: string;
  canonicalurl?: string;
  pageimage?: string;
  thumbnail?: {
    source?: string;
  };
  description?: string;
  touched?: string;
  missing?: string;
}

interface WikipediaPageInfoResponse {
  query?: {
    pages?: Record<string, WikipediaPageInfo>;
  };
}

async function fetchSummary(title: string): Promise<WikipediaSummaryResponse | null> {
  const encodedTitle = encodeURIComponent(title.replace(/\s+/g, "_"));

  return safeFetchJson<WikipediaSummaryResponse>(
    `${WIKIPEDIA_REST_BASE}${encodedTitle}`,
    {
      headers: { Accept: "application/json" }
    }
  );
}

async function searchTitles(query: string): Promise<string | null> {
  const url = new URL(WIKIPEDIA_ACTION_BASE);
  url.searchParams.set("action", "query");
  url.searchParams.set("list", "search");
  url.searchParams.set("srsearch", query);
  url.searchParams.set("srlimit", "1");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  const data = await safeFetchJson<WikipediaSearchResponse>(url.toString(), {
    headers: { Accept: "application/json" }
  });

  return data?.query?.search?.[0]?.title ?? null;
}

async function fetchPageInfo(title: string): Promise<WikipediaPageInfo | null> {
  const url = new URL(WIKIPEDIA_ACTION_BASE);
  url.searchParams.set("action", "query");
  url.searchParams.set("prop", "info|pageimages|description");
  url.searchParams.set("titles", title);
  url.searchParams.set("inprop", "url");
  url.searchParams.set("piprop", "thumbnail|name");
  url.searchParams.set("pithumbsize", "800");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  const data = await safeFetchJson<WikipediaPageInfoResponse>(url.toString(), {
    headers: { Accept: "application/json" }
  });
  const pages = data?.query?.pages;

  if (!pages) {
    return null;
  }

  const page = Object.values(pages)[0];

  if (!page || page.missing) {
    return null;
  }

  return page;
}

function dedupeByUrl<T extends { url: string }>(items: T[]): T[] {
  return items.filter(
    (item, index, array) => array.findIndex((candidate) => candidate.url === item.url) === index
  );
}

export async function searchWikipedia(query: string): Promise<GeneralSearchHit> {
  let resolvedTitle = query;
  let summary = await fetchSummary(resolvedTitle);

  if (!summary?.extract || summary.extract.length < 40) {
    const searchedTitle = await searchTitles(query);

    if (searchedTitle) {
      resolvedTitle = searchedTitle;
      summary = await fetchSummary(searchedTitle);
    }
  }

  const pageInfo = await fetchPageInfo(resolvedTitle);
  const title = summary?.title ?? resolvedTitle;
  const overview = summary?.extract?.trim();
  const articleUrl =
    summary?.content_urls?.desktop?.page ??
    pageInfo?.fullurl ??
    pageInfo?.canonicalurl;
  const imageUrl =
    summary?.originalimage?.source ??
    summary?.thumbnail?.source ??
    pageInfo?.thumbnail?.source;
  const imagePageUrl = pageInfo?.pageimage
    ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(pageInfo.pageimage)}`
    : undefined;

  const generalSources: SourceLink[] = articleUrl
    ? [
        {
          title: "Wikipedia article",
          url: articleUrl,
          sourceType: "general",
          description: "General overview and background context."
        }
      ]
    : [];

  const visualResources: VisualResource[] = dedupeByUrl(
    [
      imagePageUrl
        ? {
            title: `${title} image`,
            url: imagePageUrl,
            description: "Trusted Wikimedia image resource."
          }
        : undefined,
      imageUrl
        ? {
            title: `${title} image file`,
            url: imageUrl,
            description: "Trusted Wikimedia-hosted image file."
          }
        : undefined
    ].filter(Boolean) as VisualResource[]
  );

  const keyFacts = [
    summary?.description ? `Description: ${summary.description}` : null,
    pageInfo?.description ? `Topic type: ${pageInfo.description}` : null,
    overview ? `Overview length: ${overview.length} characters` : null
  ].filter(Boolean) as string[];

  return {
    title,
    overview,
    imageUrls: imageUrl ? [imageUrl] : [],
    visualResources,
    generalSources,
    keyFacts,
    snippets: [overview].filter(Boolean) as string[]
  };
}
