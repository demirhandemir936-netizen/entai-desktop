export interface AskQueryPayload {
  originalQuery: string;
  normalizedQuery: string;
}

export interface VisualResource {
  title: string;
  url: string;
  description?: string;
}

export interface SourceLink {
  title: string;
  url: string;
  sourceType?: "general" | "patient" | "academic" | "visual";
  description?: string;
}

export type SourceRole = "general" | "patient" | "academic";

export type EvidenceTag =
  | "overview"
  | "keyFact"
  | "symptoms"
  | "causes"
  | "relatedDiseases"
  | "differentialDiagnosis"
  | "diagnosisCriteria"
  | "diagnosticEvaluation"
  | "ctFindings"
  | "mriFindings"
  | "treatment"
  | "redFlags";

export type TopicFamily =
  | "general-ent"
  | "otology"
  | "rhinology"
  | "laryngology"
  | "head-neck-surgery";

export interface EvidenceRecord {
  id: string;
  title: string;
  snippet: string;
  url: string;
  sourceRole: SourceRole;
  sourceName: string;
  confidence: number;
  evidenceTags: EvidenceTag[];
  journal?: string;
  year?: string;
}

export interface SectionEvidenceMap {
  relatedDiseases: EvidenceRecord[];
  symptoms: EvidenceRecord[];
  causes: EvidenceRecord[];
  differentialDiagnosis: EvidenceRecord[];
  diagnosisCriteria: EvidenceRecord[];
  diagnosticEvaluation: EvidenceRecord[];
  ctFindings: EvidenceRecord[];
  mriFindings: EvidenceRecord[];
  treatment: EvidenceRecord[];
  redFlags: EvidenceRecord[];
}

export interface AcademicArticleHit {
  title: string;
  url: string;
  abstractText?: string;
  journal?: string;
  year?: string;
  citedByCount?: number;
  isOpenAccess?: boolean;
  sourceName: string;
}

export interface PatientTopicHit {
  title: string;
  url: string;
  description?: string;
  aliases: string[];
  matchedAlias?: string;
}

export interface SearchResult {
  title: string;
  overview: string;
  keyFacts: string[];
  relatedDiseases?: string[];
  symptoms?: string[];
  causes?: string[];
  differentialDiagnosis?: string[];
  diagnosisCriteria?: string[];
  diagnosticEvaluation?: string[];
  ctFindings?: string[];
  mriFindings?: string[];
  treatment?: string[];
  redFlags?: string[];
  imageUrls: string[];
  visualResources: VisualResource[];
  generalSources: SourceLink[];
  patientSources: SourceLink[];
  academicSources: SourceLink[];
  limitationsNote: string;
  safetyNote?: string;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  query: string;
  result: SearchResult;
}

export type RequestStatus = "idle" | "loading" | "success" | "error";

export type ResearchDepth = "basic" | "expanded";

export interface GeneralSearchHit {
  title?: string;
  overview?: string;
  imageUrls: string[];
  visualResources: VisualResource[];
  generalSources: SourceLink[];
  keyFacts: string[];
  snippets: string[];
}

export interface AcademicSearchHit {
  academicSources: SourceLink[];
  snippets: string[];
  keyFacts: string[];
  articles: AcademicArticleHit[];
}

export interface PatientSearchHit {
  patientSources: SourceLink[];
  snippets: string[];
  keyFacts: string[];
  matchedTopic?: PatientTopicHit;
}
