import { invoke } from "@tauri-apps/api/core";
import { filterTrustedStringUrls, filterTrustedUrls } from "@/lib/trusted-domains";
import { HistoryItem, SearchResult } from "@/types/search";

function normalizeSearchResult(result: unknown): SearchResult | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const candidate = result as Record<string, unknown>;
  const overview =
    typeof candidate.overview === "string"
      ? candidate.overview
      : typeof candidate.summary === "string"
        ? candidate.summary
        : "";

  if (!overview) {
    return null;
  }

  const keyFacts = Array.isArray(candidate.keyFacts)
    ? candidate.keyFacts.filter((item): item is string => typeof item === "string")
    : Array.isArray(candidate.key_facts)
      ? (candidate.key_facts as Array<Record<string, unknown>>)
          .map((item) => {
            const label = typeof item?.label === "string" ? item.label : "";
            const value = typeof item?.value === "string" ? item.value : "";
            return [label, value].filter(Boolean).join(": ");
          })
          .filter(Boolean)
      : [];

  return {
    title:
      typeof candidate.title === "string" ? candidate.title : "Saved ENTAI result",
    overview,
    keyFacts,
    relatedDiseases: Array.isArray(candidate.relatedDiseases)
      ? candidate.relatedDiseases.filter((item): item is string => typeof item === "string")
      : undefined,
    symptoms: Array.isArray(candidate.symptoms)
      ? candidate.symptoms.filter((item): item is string => typeof item === "string")
      : undefined,
    causes: Array.isArray(candidate.causes)
      ? candidate.causes.filter((item): item is string => typeof item === "string")
      : undefined,
    differentialDiagnosis: Array.isArray(candidate.differentialDiagnosis)
      ? candidate.differentialDiagnosis.filter((item): item is string => typeof item === "string")
      : undefined,
    diagnosisCriteria: Array.isArray(candidate.diagnosisCriteria)
      ? candidate.diagnosisCriteria.filter((item): item is string => typeof item === "string")
      : undefined,
    diagnosticEvaluation: Array.isArray(candidate.diagnosticEvaluation)
      ? candidate.diagnosticEvaluation.filter((item): item is string => typeof item === "string")
      : Array.isArray(candidate.diagnosis)
        ? candidate.diagnosis.filter((item): item is string => typeof item === "string")
        : undefined,
    ctFindings: Array.isArray(candidate.ctFindings)
      ? candidate.ctFindings.filter((item): item is string => typeof item === "string")
      : undefined,
    mriFindings: Array.isArray(candidate.mriFindings)
      ? candidate.mriFindings.filter((item): item is string => typeof item === "string")
      : undefined,
    treatment: Array.isArray(candidate.treatment)
      ? candidate.treatment.filter((item): item is string => typeof item === "string")
      : Array.isArray(candidate.treatmentOverview)
        ? candidate.treatmentOverview.filter((item): item is string => typeof item === "string")
        : undefined,
    redFlags: Array.isArray(candidate.redFlags)
      ? candidate.redFlags.filter((item): item is string => typeof item === "string")
      : undefined,
    imageUrls: filterTrustedStringUrls(
      Array.isArray(candidate.imageUrls)
        ? candidate.imageUrls.filter((item): item is string => typeof item === "string")
        : typeof candidate.imageUrl === "string"
          ? [candidate.imageUrl]
          : []
    ),
    visualResources: filterTrustedUrls(
      Array.isArray(candidate.visualResources)
        ? candidate.visualResources.filter(
          (item): item is SearchResult["visualResources"][number] =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).url === "string" &&
            typeof (item as Record<string, unknown>).title === "string"
        )
        : Array.isArray(candidate.visual_resources)
          ? (candidate.visual_resources as Array<Record<string, unknown>>)
              .map((item) => ({
                title:
                  typeof item.label === "string"
                    ? item.label
                    : typeof item.title === "string"
                      ? item.title
                      : "Visual resource",
                url: typeof item.url === "string" ? item.url : "",
                description:
                  typeof item.description === "string" ? item.description : undefined
              }))
              .filter((item) => item.url)
          : []
    ),
    generalSources: filterTrustedUrls(
      Array.isArray(candidate.generalSources)
        ? candidate.generalSources.filter(
          (item): item is SearchResult["generalSources"][number] =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).url === "string" &&
            typeof (item as Record<string, unknown>).title === "string"
        )
        : Array.isArray(candidate.sources)
          ? (candidate.sources as Array<Record<string, unknown>>)
              .map((item) => ({
                title:
                  typeof item.label === "string"
                    ? item.label
                    : typeof item.title === "string"
                      ? item.title
                      : "Source",
                url: typeof item.url === "string" ? item.url : "",
                sourceType: "general" as const,
                description:
                  typeof item.description === "string" ? item.description : undefined
              }))
              .filter((item) => item.url)
          : []
    ),
    patientSources: filterTrustedUrls(
      Array.isArray(candidate.patientSources)
        ? candidate.patientSources.filter(
          (item): item is SearchResult["patientSources"][number] =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).url === "string" &&
            typeof (item as Record<string, unknown>).title === "string"
        )
        : []
    ),
    academicSources: filterTrustedUrls(
      Array.isArray(candidate.academicSources)
        ? candidate.academicSources.filter(
          (item): item is SearchResult["academicSources"][number] =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Record<string, unknown>).url === "string" &&
            typeof (item as Record<string, unknown>).title === "string"
        )
        : []
    ),
    limitationsNote:
      typeof candidate.limitationsNote === "string"
        ? candidate.limitationsNote
        : typeof candidate.limitations === "string"
          ? candidate.limitations
          : "Saved result from ENTAI history.",
    safetyNote:
      typeof candidate.safetyNote === "string"
        ? candidate.safetyNote
        : typeof candidate.medicalSafetyNote === "string"
          ? candidate.medicalSafetyNote
          : undefined
  };
}

function normalizeHistoryItem(item: unknown): HistoryItem | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const candidate = item as Record<string, unknown>;
  const result = normalizeSearchResult(candidate.result);

  if (
    !result ||
    typeof candidate.id !== "string" ||
    typeof candidate.timestamp !== "string" ||
    typeof candidate.query !== "string"
  ) {
    return null;
  }

  return {
    id: candidate.id,
    timestamp: candidate.timestamp,
    query: candidate.query,
    result
  };
}

export async function saveHistoryItem(item: HistoryItem): Promise<void> {
  await invoke("save_history_item", { item });
}

export async function loadHistory(): Promise<HistoryItem[]> {
  const raw = await invoke<unknown[]>("load_history");

  return Array.isArray(raw)
    ? raw
        .map((item) => normalizeHistoryItem(item))
        .filter((item): item is HistoryItem => item !== null)
    : [];
}

export async function clearHistory(): Promise<void> {
  await invoke("clear_history");
}
