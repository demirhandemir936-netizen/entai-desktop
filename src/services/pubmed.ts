import { safeFetchJson, safeFetchText } from "@/lib/fetch-with-timeout";
import { AcademicArticleHit, AcademicSearchHit, SourceLink } from "@/types/search";

const EUTILS_BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

interface PubMedSearchResponse {
  esearchresult?: {
    idlist?: string[];
  };
}

interface PubMedSummaryItem {
  uid: string;
  title?: string;
  pubdate?: string;
  fulljournalname?: string;
  authors?: Array<{ name: string }>;
}

interface PubMedSummaryResponse {
  result?: Record<string, PubMedSummaryItem | string[]>;
}

function buildAcademicQuery(queries: string[]): string {
  return queries.length === 1
    ? queries[0]
    : queries.map((query) => `"${query}"`).join(" OR ");
}

function parsePubMedArticles(xml: string): AcademicArticleHit[] {
  const parser = new DOMParser();
  const document = parser.parseFromString(xml, "text/xml");
  const articles = Array.from(document.querySelectorAll("PubmedArticle"));

  return articles
    .map((article) => {
      const pmid = article.querySelector("PMID")?.textContent?.trim();
      const title = article.querySelector("ArticleTitle")?.textContent?.trim();
      const abstractText = Array.from(article.querySelectorAll("AbstractText"))
        .map((node) => node.textContent?.trim())
        .filter(Boolean)
        .join(" ");
      const journal = article.querySelector("Journal > Title")?.textContent?.trim();
      const year =
        article.querySelector("PubDate > Year")?.textContent?.trim() ??
        article.querySelector("ArticleDate > Year")?.textContent?.trim();

      if (!pmid || !title) {
        return null;
      }

      return {
        title,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        abstractText: abstractText || undefined,
        journal,
        year,
        sourceName: "PubMed"
      };
    })
    .filter(Boolean) as AcademicArticleHit[];
}

export async function searchPubMed(queries: string[]): Promise<AcademicSearchHit> {
  const searchUrl = new URL(`${EUTILS_BASE}/esearch.fcgi`);
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", buildAcademicQuery(queries));
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("retmax", "6");
  searchUrl.searchParams.set("sort", "relevance");

  const searchData = await safeFetchJson<PubMedSearchResponse>(searchUrl.toString(), {
    headers: { Accept: "application/json" }
  });
  const ids = searchData?.esearchresult?.idlist ?? [];

  if (ids.length === 0) {
    return {
      academicSources: [],
      snippets: [],
      keyFacts: [],
      articles: []
    };
  }

  const summaryUrl = new URL(`${EUTILS_BASE}/esummary.fcgi`);
  summaryUrl.searchParams.set("db", "pubmed");
  summaryUrl.searchParams.set("id", ids.join(","));
  summaryUrl.searchParams.set("retmode", "json");

  const summaryData = await safeFetchJson<PubMedSummaryResponse>(summaryUrl.toString(), {
    headers: { Accept: "application/json" }
  });
  const result = summaryData?.result ?? {};

  const fetchUrl = new URL(`${EUTILS_BASE}/efetch.fcgi`);
  fetchUrl.searchParams.set("db", "pubmed");
  fetchUrl.searchParams.set("id", ids.join(","));
  fetchUrl.searchParams.set("retmode", "xml");

  const xml = await safeFetchText(fetchUrl.toString(), {
    headers: { Accept: "application/xml,text/xml" }
  });
  const articles = xml ? parsePubMedArticles(xml) : [];

  const academicSources: SourceLink[] = ids
    .map((id) => result[id] as PubMedSummaryItem | undefined)
    .filter(Boolean)
    .map((item) => ({
      title: item?.title ?? `PubMed article ${item?.uid ?? ""}`.trim(),
      url: `https://pubmed.ncbi.nlm.nih.gov/${item?.uid}/`,
      sourceType: "academic" as const,
      description: [
        item?.authors?.slice(0, 3).map((author) => author.name).join(", "),
        item?.fulljournalname,
        item?.pubdate
      ]
        .filter(Boolean)
        .join(" | ")
    }));

  return {
    academicSources,
    snippets: articles
      .map((article) => article.abstractText)
      .filter((snippet): snippet is string => Boolean(snippet))
      .slice(0, 4),
    keyFacts: [`PubMed results: ${academicSources.length} biomedical article records linked`],
    articles: articles.length > 0 ? articles : academicSources.map((source) => ({
      title: source.title,
      url: source.url,
      abstractText: source.description,
      sourceName: "PubMed"
    }))
  };
}
