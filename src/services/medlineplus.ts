import { PatientSearchHit, SourceLink } from "@/types/search";
import { MEDLINEPLUS_TOPIC_INDEX } from "@/services/medlineplus-topic-index";

function scoreTopic(query: string, aliases: string[]): number {
  return aliases.reduce((bestScore, alias) => {
    if (query === alias) {
      return Math.max(bestScore, 3);
    }

    if (query.includes(alias)) {
      return Math.max(bestScore, 2);
    }

    if (alias.includes(query)) {
      return Math.max(bestScore, 1);
    }

    return bestScore;
  }, 0);
}

export async function searchMedlinePlus(query: string): Promise<PatientSearchHit> {
  const normalizedQuery = query.toLowerCase();
  const matchedTopic = MEDLINEPLUS_TOPIC_INDEX.map((topic) => ({
    ...topic,
    matchedAlias: topic.aliases.find((alias) => normalizedQuery.includes(alias)),
    score: scoreTopic(normalizedQuery, topic.aliases)
  }))
    .filter((topic) => topic.score > 0)
    .sort((left, right) => right.score - left.score)[0];

  if (!matchedTopic) {
    return {
      patientSources: [],
      snippets: [],
      keyFacts: []
    };
  }

  const patientSource: SourceLink = {
    title: matchedTopic.title,
    url: matchedTopic.url,
    sourceType: "patient",
    description: matchedTopic.description
  };

  return {
    patientSources: [patientSource],
    snippets: [matchedTopic.description ?? ""].filter(Boolean),
    keyFacts: [`MedlinePlus topic match: ${matchedTopic.title}`],
    matchedTopic: {
      title: matchedTopic.title,
      url: matchedTopic.url,
      aliases: matchedTopic.aliases,
      description: matchedTopic.description,
      matchedAlias: matchedTopic.matchedAlias
    }
  };
}
