import { filterTrustedStringUrls, filterTrustedUrls } from "@/lib/trusted-domains";
import { searchDuckDuckGo } from "@/services/duckduckgo";
import { normalizeAcademicEvidence, normalizeGeneralEvidence, normalizePatientEvidence } from "@/services/evidence/normalize-evidence";
import { buildSearchQueries } from "@/services/evidence/query-expansion";
import { extractMedicalSections } from "@/services/evidence/extract-medical-sections";
import { classifyTopicFamilies } from "@/services/evidence/topic-classifier";
import { searchEuropePmc } from "@/services/europe-pmc";
import { generateFreeVisualInfo } from "@/services/generate-free-visual-info";
import { searchMedlinePlus } from "@/services/medlineplus";
import { searchPubMed } from "@/services/pubmed";
import { searchWikipedia } from "@/services/wikipedia";
import {
  AcademicSearchHit,
  EvidenceRecord,
  GeneralSearchHit,
  PatientSearchHit,
  ResearchDepth,
  SearchResult,
  SourceLink,
  VisualResource
} from "@/types/search";

const DEFAULT_OVERVIEW =
  "ENTAI found limited information from the available free educational and biomedical sources for this query.";

const MEDICAL_SAFETY_NOTE =
  "This content is for general educational purposes only and is not a personal diagnosis or treatment plan.";

const LIMITATIONS_NOTE =
  "This result was generated from free public educational and biomedical sources. It may be incomplete and should be verified with authoritative clinical references.";

function dedupeStrings(values: Array<string | undefined | null>, limit?: number): string[] {
  const deduped = values
    .map((value) => value?.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter(
      (value, index, array) =>
        array.findIndex((candidate) => candidate?.toLowerCase() === value?.toLowerCase()) === index
    ) as string[];

  return typeof limit === "number" ? deduped.slice(0, limit) : deduped;
}

function dedupeByUrl<T extends { url: string }>(items: T[], limit?: number): T[] {
  const deduped = items.filter(
    (item, index, array) => array.findIndex((candidate) => candidate.url === item.url) === index
  );

  return typeof limit === "number" ? deduped.slice(0, limit) : deduped;
}

function dedupeEvidenceRecords(items: EvidenceRecord[]): EvidenceRecord[] {
  return items.filter(
    (item, index, array) =>
      array.findIndex(
        (candidate) =>
          candidate.url === item.url && candidate.snippet.toLowerCase() === item.snippet.toLowerCase()
      ) === index
  );
}

function settledValue<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function emptyGeneralHit(): GeneralSearchHit {
  return {
    imageUrls: [],
    visualResources: [],
    generalSources: [],
    keyFacts: [],
    snippets: []
  };
}

function emptyAcademicHit(): AcademicSearchHit {
  return {
    academicSources: [],
    snippets: [],
    keyFacts: [],
    articles: []
  };
}

function emptyPatientHit(): PatientSearchHit {
  return {
    patientSources: [],
    snippets: [],
    keyFacts: []
  };
}

function buildOverview(generalHits: GeneralSearchHit[], evidenceRecords: EvidenceRecord[]): string {
  const directOverview =
    generalHits.find((hit) => hit.overview && hit.overview.length > 60)?.overview ??
    dedupeStrings(evidenceRecords.map((record) => record.snippet), 1)[0];

  return directOverview ?? DEFAULT_OVERVIEW;
}

function buildKeyFacts(
  generalHits: GeneralSearchHit[],
  academicHits: AcademicSearchHit[],
  patientHits: PatientSearchHit[],
  evidenceRecords: EvidenceRecord[]
): string[] {
  const evidenceFacts = evidenceRecords
    .filter((record) => record.evidenceTags.includes("keyFact") || record.evidenceTags.includes("overview"))
    .map((record) => record.snippet);

  return dedupeStrings(
    [
      ...generalHits.flatMap((hit) => hit.keyFacts),
      ...academicHits.flatMap((hit) => hit.keyFacts),
      ...patientHits.flatMap((hit) => hit.keyFacts),
      ...evidenceFacts
    ],
    8
  );
}

function buildTitle(
  query: string,
  wikipediaResult: GeneralSearchHit,
  duckDuckGoResult: GeneralSearchHit,
  medlinePlusResult: PatientSearchHit
): string {
  return (
    wikipediaResult.title ||
    duckDuckGoResult.title ||
    medlinePlusResult.matchedTopic?.title ||
    `Educational results for "${query}"`
  );
}

function buildImageUrls(...groups: GeneralSearchHit[]): string[] {
  return filterTrustedStringUrls(dedupeStrings(groups.flatMap((group) => group.imageUrls), 5));
}

function buildVisualResources(...groups: GeneralSearchHit[]): VisualResource[] {
  return generateFreeVisualInfo(groups.flatMap((group) => group.visualResources));
}

function buildGeneralSources(...groups: GeneralSearchHit[]): SourceLink[] {
  return dedupeByUrl(filterTrustedUrls(groups.flatMap((group) => group.generalSources)), 6);
}

function buildPatientSources(hit: PatientSearchHit): SourceLink[] {
  return dedupeByUrl(filterTrustedUrls(hit.patientSources), 3);
}

function buildAcademicSources(...groups: AcademicSearchHit[]): SourceLink[] {
  return dedupeByUrl(filterTrustedUrls(groups.flatMap((group) => group.academicSources)), 8);
}

function withUndefinedIfEmpty(values: string[]): string[] | undefined {
  return values.length > 0 ? values : undefined;
}

export async function searchFreeSources(
  query: string,
  researchDepth: ResearchDepth
): Promise<SearchResult> {
  const topicFamilies = classifyTopicFamilies(query);
  const expandedQueries = buildSearchQueries(query, topicFamilies);

  const [wikipediaSettled, duckSettled] = await Promise.allSettled([
    searchWikipedia(query),
    searchDuckDuckGo(query)
  ]);

  const wikipediaResult = settledValue(wikipediaSettled) ?? emptyGeneralHit();
  const duckDuckGoResult = settledValue(duckSettled) ?? emptyGeneralHit();

  const expandedResults =
    researchDepth === "expanded"
      ? await Promise.allSettled([
          searchEuropePmc(expandedQueries),
          searchPubMed(expandedQueries),
          searchMedlinePlus(query)
        ])
      : [];

  const europePmcResult =
    researchDepth === "expanded" ? settledValue(expandedResults[0]) ?? emptyAcademicHit() : emptyAcademicHit();
  const pubMedResult =
    researchDepth === "expanded" ? settledValue(expandedResults[1]) ?? emptyAcademicHit() : emptyAcademicHit();
  const medlinePlusResult =
    researchDepth === "expanded" ? settledValue(expandedResults[2]) ?? emptyPatientHit() : emptyPatientHit();

  const generalHits = [wikipediaResult, duckDuckGoResult];
  const academicHits = [europePmcResult, pubMedResult];
  const patientHits = [medlinePlusResult];

  const evidenceRecords = dedupeEvidenceRecords(
    [
      ...normalizeGeneralEvidence([
        { sourceName: "Wikipedia", hit: wikipediaResult },
        { sourceName: "DuckDuckGo", hit: duckDuckGoResult }
      ]),
      ...normalizeAcademicEvidence([
        { sourceName: "Europe PMC", hit: europePmcResult },
        { sourceName: "PubMed", hit: pubMedResult }
      ]),
      ...normalizePatientEvidence([{ sourceName: "MedlinePlus", hit: medlinePlusResult }])
    ]
  ).slice(0, 80);

  const sections = extractMedicalSections(evidenceRecords, topicFamilies);
  const title = buildTitle(query, wikipediaResult, duckDuckGoResult, medlinePlusResult);
  const overview = buildOverview(generalHits, evidenceRecords);
  const keyFacts = buildKeyFacts(generalHits, academicHits, patientHits, evidenceRecords);
  const imageUrls = buildImageUrls(wikipediaResult, duckDuckGoResult);
  const visualResources = buildVisualResources(wikipediaResult, duckDuckGoResult);
  const generalSources = buildGeneralSources(wikipediaResult, duckDuckGoResult);
  const patientSources = buildPatientSources(medlinePlusResult);
  const academicSources = buildAcademicSources(europePmcResult, pubMedResult);

  return {
    title,
    overview,
    keyFacts,
    relatedDiseases: withUndefinedIfEmpty(sections.relatedDiseases),
    symptoms: withUndefinedIfEmpty(sections.symptoms),
    causes: withUndefinedIfEmpty(sections.causes),
    differentialDiagnosis: withUndefinedIfEmpty(sections.differentialDiagnosis),
    diagnosisCriteria: withUndefinedIfEmpty(sections.diagnosisCriteria),
    diagnosticEvaluation: withUndefinedIfEmpty(sections.diagnosticEvaluation),
    ctFindings: withUndefinedIfEmpty(sections.ctFindings),
    mriFindings: withUndefinedIfEmpty(sections.mriFindings),
    treatment: withUndefinedIfEmpty(sections.treatment),
    redFlags: withUndefinedIfEmpty(sections.redFlags),
    imageUrls,
    visualResources,
    generalSources,
    patientSources,
    academicSources,
    limitationsNote: LIMITATIONS_NOTE,
    safetyNote: MEDICAL_SAFETY_NOTE
  };
}
