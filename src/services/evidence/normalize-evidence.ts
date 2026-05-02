import {
  AcademicSearchHit,
  EvidenceRecord,
  EvidenceTag,
  GeneralSearchHit,
  PatientSearchHit,
  SourceRole
} from "@/types/search";

const TAG_PATTERNS: Array<{ tag: EvidenceTag; patterns: RegExp[] }> = [
  {
    tag: "symptoms",
    patterns: [
      /\bsymptoms?\b/i,
      /\bpresents? with\b/i,
      /\bmanifestations?\b/i,
      /\bhearing loss\b/i,
      /\bdizziness\b/i,
      /\botalgia\b/i
    ]
  },
  {
    tag: "causes",
    patterns: [/\bcauses?\b/i, /\betiology\b/i, /\bassociated with\b/i, /\brisk factor\b/i]
  },
  {
    tag: "relatedDiseases",
    patterns: [/\bassociated disorders?\b/i, /\brelated\b/i, /\bcomorbid/i, /\bassociation\b/i]
  },
  {
    tag: "differentialDiagnosis",
    patterns: [/\bdifferential\b/i, /\bdistinguish(?:ed)? from\b/i, /\bmimics?\b/i]
  },
  {
    tag: "diagnosisCriteria",
    patterns: [/\bdiagnostic criteria\b/i, /\bcriteria for diagnosis\b/i, /\bclassified as\b/i]
  },
  {
    tag: "diagnosticEvaluation",
    patterns: [
      /\bdiagnos(?:is|tic)\b/i,
      /\bevaluation\b/i,
      /\bworkup\b/i,
      /\baudiometr/i,
      /\bendoscopy\b/i,
      /\botoscopy\b/i
    ]
  },
  {
    tag: "ctFindings",
    patterns: [/\bct\b/i, /\bcomputed tomography\b/i, /\btemporal bone ct\b/i]
  },
  {
    tag: "mriFindings",
    patterns: [/\bmri\b/i, /\bmagnetic resonance imaging\b/i]
  },
  {
    tag: "treatment",
    patterns: [/\btreat(?:ment|ed|ing)?\b/i, /\bmanagement\b/i, /\btherapy\b/i, /\bsurgery\b/i]
  },
  {
    tag: "redFlags",
    patterns: [/\bred flags?\b/i, /\burgent\b/i, /\bemergenc/i, /\bsudden\b/i, /\bsevere\b/i]
  },
  {
    tag: "overview",
    patterns: [/\bis a\b/i, /\brefer(?:s)? to\b/i, /\bdisorder\b/i, /\bcondition\b/i]
  },
  {
    tag: "keyFact",
    patterns: [/\bcommon\b/i, /\bprevalence\b/i, /\bincidence\b/i, /\baffects\b/i]
  }
];

function splitIntoEvidenceUnits(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.replace(/\s+/g, " ").trim())
    .filter((sentence) => sentence.length >= 40);
}

function detectEvidenceTags(text: string): EvidenceTag[] {
  const tags = TAG_PATTERNS.filter(({ patterns }) =>
    patterns.some((pattern) => pattern.test(text))
  ).map(({ tag }) => tag);

  return tags.length > 0 ? tags : ["overview"];
}

function normalizeRecords(
  sourceName: string,
  sourceRole: SourceRole,
  hits: Array<{ title: string; snippet: string; url: string; confidence?: number; journal?: string; year?: string }>
): EvidenceRecord[] {
  return hits.flatMap((hit, index) => {
    const snippets = splitIntoEvidenceUnits([hit.title, hit.snippet].filter(Boolean).join(". "));

    return snippets.map((snippet, snippetIndex) => ({
      id: `${sourceName}-${index}-${snippetIndex}-${hit.url}`,
      title: hit.title,
      snippet,
      url: hit.url,
      sourceRole,
      sourceName,
      confidence: hit.confidence ?? 0.5,
      evidenceTags: detectEvidenceTags(snippet),
      journal: hit.journal,
      year: hit.year
    }));
  });
}

export function normalizeGeneralEvidence(hits: Array<{ sourceName: string; hit: GeneralSearchHit }>): EvidenceRecord[] {
  return hits.flatMap(({ sourceName, hit }) =>
    normalizeRecords(
      sourceName,
      "general",
      (hit.generalSources.length > 0
        ? hit.generalSources.map((source, index) => ({
            title: hit.title ?? source.title ?? `General source ${index + 1}`,
            snippet: [hit.overview, ...hit.snippets].filter(Boolean).join(" "),
            url: source.url,
            confidence: sourceName === "Wikipedia" ? 0.86 : 0.68
          }))
        : hit.snippets.length > 0
          ? [
              {
                title: hit.title ?? sourceName,
                snippet: [hit.overview, ...hit.snippets].filter(Boolean).join(" "),
                url: `https://duckduckgo.com/?q=${encodeURIComponent(hit.title ?? sourceName)}`,
                confidence: 0.6
              }
            ]
          : [])
    )
  );
}

export function normalizePatientEvidence(hits: Array<{ sourceName: string; hit: PatientSearchHit }>): EvidenceRecord[] {
  return hits.flatMap(({ sourceName, hit }) =>
    normalizeRecords(
      sourceName,
      "patient",
      hit.patientSources.map((source) => ({
        title: source.title,
        snippet: [source.description, ...hit.snippets].filter(Boolean).join(" "),
        url: source.url,
        confidence: 0.72
      }))
    )
  );
}

export function normalizeAcademicEvidence(hits: Array<{ sourceName: string; hit: AcademicSearchHit }>): EvidenceRecord[] {
  return hits.flatMap(({ sourceName, hit }) =>
    normalizeRecords(
      sourceName,
      "academic",
      hit.articles.map((article) => ({
        title: article.title,
        snippet: article.abstractText ?? hit.snippets.join(" "),
        url: article.url,
        confidence:
          sourceName === "Europe PMC"
            ? 0.88 + Math.min((article.citedByCount ?? 0) / 500, 0.06)
            : 0.82,
        journal: article.journal,
        year: article.year
      }))
    )
  );
}
