import { EvidenceRecord, EvidenceTag, SectionEvidenceMap, TopicFamily } from "@/types/search";

interface SectionConfig {
  key: keyof SectionEvidenceMap;
  title: string;
  tags: EvidenceTag[];
  limit: number;
  sourceRoles?: Array<EvidenceRecord["sourceRole"]>;
  topicBoost?: TopicFamily[];
}

const SECTION_CONFIGS: SectionConfig[] = [
  {
    key: "relatedDiseases",
    title: "related diseases",
    tags: ["relatedDiseases", "causes"],
    limit: 4
  },
  {
    key: "symptoms",
    title: "symptoms",
    tags: ["symptoms"],
    limit: 5
  },
  {
    key: "causes",
    title: "causes",
    tags: ["causes"],
    limit: 4
  },
  {
    key: "differentialDiagnosis",
    title: "differential diagnosis",
    tags: ["differentialDiagnosis"],
    limit: 4,
    sourceRoles: ["academic"]
  },
  {
    key: "diagnosisCriteria",
    title: "diagnosis criteria",
    tags: ["diagnosisCriteria"],
    limit: 4,
    sourceRoles: ["academic"]
  },
  {
    key: "diagnosticEvaluation",
    title: "diagnostic evaluation",
    tags: ["diagnosticEvaluation"],
    limit: 4,
    sourceRoles: ["academic", "patient", "general"]
  },
  {
    key: "ctFindings",
    title: "ct findings",
    tags: ["ctFindings"],
    limit: 3,
    sourceRoles: ["academic"]
  },
  {
    key: "mriFindings",
    title: "mri findings",
    tags: ["mriFindings"],
    limit: 3,
    sourceRoles: ["academic"]
  },
  {
    key: "treatment",
    title: "treatment",
    tags: ["treatment"],
    limit: 5
  },
  {
    key: "redFlags",
    title: "red flags",
    tags: ["redFlags"],
    limit: 4
  }
];

function dedupe(values: string[]): string[] {
  return values.filter(
    (value, index, array) =>
      array.findIndex((candidate) => candidate.toLowerCase() === value.toLowerCase()) === index
  );
}

function scoreRecord(
  record: EvidenceRecord,
  config: SectionConfig,
  topicFamilies: TopicFamily[]
): number {
  let score = record.confidence;
  score += record.evidenceTags.filter((tag) => config.tags.includes(tag)).length * 0.8;

  if (config.sourceRoles?.includes(record.sourceRole)) {
    score += 0.35;
  }

  if (
    topicFamilies.includes("otology") &&
    /\b(ear|hearing|vestibular|tinnitus|vertigo)\b/i.test(record.snippet)
  ) {
    score += 0.15;
  }

  if (
    topicFamilies.includes("rhinology") &&
    /\b(nasal|sinus|sept|epistaxis|polyp)\b/i.test(record.snippet)
  ) {
    score += 0.15;
  }

  return score;
}

function toRankedSectionItems(
  records: EvidenceRecord[],
  config: SectionConfig,
  topicFamilies: TopicFamily[]
): string[] {
  const filtered = records.filter((record) => {
    const hasTag = record.evidenceTags.some((tag) => config.tags.includes(tag));
    const roleAllowed = !config.sourceRoles || config.sourceRoles.includes(record.sourceRole);
    return hasTag && roleAllowed;
  });

  const ranked = filtered
    .map((record) => ({
      snippet: record.snippet,
      score: scoreRecord(record, config, topicFamilies)
    }))
    .sort((left, right) => right.score - left.score)
    .map((item) => item.snippet);

  return dedupe(ranked).slice(0, config.limit);
}

export function buildSectionEvidenceMap(
  evidenceRecords: EvidenceRecord[],
  topicFamilies: TopicFamily[]
): SectionEvidenceMap {
  return {
    relatedDiseases: SECTION_CONFIGS[0]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[0].tags.includes(tag))
        )
      : [],
    symptoms: SECTION_CONFIGS[1]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[1].tags.includes(tag))
        )
      : [],
    causes: SECTION_CONFIGS[2]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[2].tags.includes(tag))
        )
      : [],
    differentialDiagnosis: SECTION_CONFIGS[3]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[3].tags.includes(tag))
        )
      : [],
    diagnosisCriteria: SECTION_CONFIGS[4]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[4].tags.includes(tag))
        )
      : [],
    diagnosticEvaluation: SECTION_CONFIGS[5]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[5].tags.includes(tag))
        )
      : [],
    ctFindings: SECTION_CONFIGS[6]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[6].tags.includes(tag))
        )
      : [],
    mriFindings: SECTION_CONFIGS[7]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[7].tags.includes(tag))
        )
      : [],
    treatment: SECTION_CONFIGS[8]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[8].tags.includes(tag))
        )
      : [],
    redFlags: SECTION_CONFIGS[9]
      ? evidenceRecords.filter((record) =>
          record.evidenceTags.some((tag) => SECTION_CONFIGS[9].tags.includes(tag))
        )
      : []
  };
}

export function extractMedicalSections(
  evidenceRecords: EvidenceRecord[],
  topicFamilies: TopicFamily[]
): Record<keyof SectionEvidenceMap, string[]> {
  const sections = Object.fromEntries(
    SECTION_CONFIGS.map((config) => [
      config.key,
      toRankedSectionItems(evidenceRecords, config, topicFamilies)
    ])
  ) as Record<keyof SectionEvidenceMap, string[]>;

  return sections;
}
