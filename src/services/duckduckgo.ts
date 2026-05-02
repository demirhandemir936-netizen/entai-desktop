import { safeFetchJson } from "@/lib/fetch-with-timeout";
import { GeneralSearchHit, SourceLink, VisualResource } from "@/types/search";

const DUCKDUCKGO_ENDPOINT = "https://api.duckduckgo.com/";

interface DuckDuckGoRelatedTopic {
  FirstURL?: string;
  Text?: string;
  Topics?: DuckDuckGoRelatedTopic[];
}

interface DuckDuckGoInstantAnswer {
  Abstract?: string;
  AbstractSource?: string;
  AbstractText?: string;
  AbstractURL?: string;
  Heading?: string;
  Image?: string;
  RelatedTopics?: DuckDuckGoRelatedTopic[];
}

function flattenRelatedTopics(topics: DuckDuckGoRelatedTopic[]): DuckDuckGoRelatedTopic[] {
  const flattened: DuckDuckGoRelatedTopic[] = [];

  for (const topic of topics) {
    if (topic.Topics?.length) {
      flattened.push(...flattenRelatedTopics(topic.Topics));
    } else {
      flattened.push(topic);
    }
  }

  return flattened;
}

function trimText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 3).trimEnd()}...`;
}

function normalizeImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) {
    return undefined;
  }

  if (imageUrl.startsWith("https://") || imageUrl.startsWith("http://")) {
    return imageUrl;
  }

  if (imageUrl.startsWith("/")) {
    return `https://duckduckgo.com${imageUrl}`;
  }

  return undefined;
}

export async function searchDuckDuckGo(query: string): Promise<GeneralSearchHit> {
  const url = new URL(DUCKDUCKGO_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("no_redirect", "1");
  url.searchParams.set("skip_disambig", "1");

  const data = await safeFetchJson<DuckDuckGoInstantAnswer>(url.toString(), {
    headers: { Accept: "application/json" }
  });

  if (!data) {
    return {
      imageUrls: [],
      visualResources: [],
      generalSources: [],
      keyFacts: [],
      snippets: []
    };
  }

  const relatedTopics = flattenRelatedTopics(data.RelatedTopics ?? []).filter(
    (topic) => topic.FirstURL && topic.Text
  );
  const imageUrl = normalizeImageUrl(data.Image);
  const sourceLink: SourceLink[] = data.AbstractURL
    ? [
        {
          title: data.AbstractSource
            ? `DuckDuckGo: ${data.AbstractSource}`
            : "DuckDuckGo instant answer",
          url: data.AbstractURL,
          sourceType: "general",
          description: "Quick general reference surfaced by DuckDuckGo."
        }
      ]
    : [];

  const visualResources: VisualResource[] = relatedTopics.slice(0, 3).map((topic) => ({
    title: trimText(topic.Text ?? "DuckDuckGo related topic", 80),
    url: topic.FirstURL ?? "",
    description: "Related topic surfaced by DuckDuckGo."
  }));

  return {
    title: data.Heading || undefined,
    overview: data.AbstractText || data.Abstract || undefined,
    imageUrls: imageUrl ? [imageUrl] : [],
    visualResources,
    generalSources: sourceLink,
    keyFacts: [
      data.AbstractSource ? `Abstract source: ${data.AbstractSource}` : null,
      relatedTopics.length > 0
        ? `Related topics: ${relatedTopics.slice(0, 3).map((topic) => trimText(topic.Text ?? "", 38)).join("; ")}`
        : null
    ].filter(Boolean) as string[],
    snippets: [data.AbstractText || data.Abstract].filter(Boolean) as string[]
  };
}
