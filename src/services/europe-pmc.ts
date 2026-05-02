import { safeFetchJson } from "@/lib/fetch-with-timeout";
import { AcademicArticleHit, AcademicSearchHit, SourceLink } from "@/types/search";

const EUROPE_PMC_SEARCH_ENDPOINT =
  "https://www.ebi.ac.uk/europepmc/webservices/rest/search";

interface EuropePmcArticle {
  id?: string;
  source?: string;
  title?: string;
  authorString?: string;
  journalTitle?: string;
  pubYear?: string;
  abstractText?: string;
  isOpenAccess?: string;
  citedByCount?: number;
  doi?: string;
}

interface EuropePmcResponse {
  resultList?: {
    result?: EuropePmcArticle[];
  };
}

function buildArticleUrl(article: EuropePmcArticle): string | null {
  if (article.source && article.id) {
    return `https://europepmc.org/article/${article.source}/${article.id}`;
  }

  return null;
}

function buildDescription(article: EuropePmcArticle): string {
  const parts = [
    article.authorString,
    article.journalTitle,
    article.pubYear ? `Published ${article.pubYear}` : null,
    typeof article.citedByCount === "number"
      ? `Cited by ${article.citedByCount}`
      : null,
    article.isOpenAccess === "Y" ? "Open access" : null
  ].filter(Boolean);

  return parts.join(" | ");
}

function buildAcademicQuery(queries: string[]): string {
  return queries.length === 1
    ? queries[0]
    : queries.map((query) => `"${query}"`).join(" OR ");
}

export async function searchEuropePmc(queries: string[]): Promise<AcademicSearchHit> {
  const url = new URL(EUROPE_PMC_SEARCH_ENDPOINT);
  url.searchParams.set("query", `${buildAcademicQuery(queries)} sort_date:y`);
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", "6");
  url.searchParams.set("resultType", "lite");

  const data = await safeFetchJson<EuropePmcResponse>(url.toString(), {
    headers: { Accept: "application/json" }
  });
  const items = data?.resultList?.result ?? [];

  const articles: AcademicArticleHit[] = items
    .map((article) => {
      const articleUrl = buildArticleUrl(article);

      if (!article.title || !articleUrl) {
        return null;
      }

      return {
        title: article.title,
        url: articleUrl,
        abstractText: article.abstractText?.trim(),
        journal: article.journalTitle,
        year: article.pubYear,
        citedByCount: article.citedByCount,
        isOpenAccess: article.isOpenAccess === "Y",
        sourceName: "Europe PMC"
      };
    })
    .filter(Boolean) as AcademicArticleHit[];

  const academicSources: SourceLink[] = articles.map((article) => ({
    title: article.title,
    url: article.url,
    sourceType: "academic" as const,
    description: buildDescription(
      items.find((item) => buildArticleUrl(item) === article.url) ?? {
        title: article.title,
        journalTitle: article.journal,
        pubYear: article.year,
        citedByCount: article.citedByCount,
        isOpenAccess: article.isOpenAccess ? "Y" : "N"
      }
    )
  }));

  return {
    academicSources,
    snippets: articles
      .map((article) => article.abstractText?.trim())
      .filter(Boolean)
      .slice(0, 4) as string[],
    keyFacts: [
      items.length > 0 ? `Europe PMC results: ${items.length} recent or relevant biomedical articles reviewed` : null
    ].filter(Boolean) as string[],
    articles
  };
}
