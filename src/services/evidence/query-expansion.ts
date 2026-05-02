import { TopicFamily } from "@/types/search";

const QUERY_EXPANSIONS: Array<{
  match: RegExp;
  expansions: string[];
}> = [
  {
    match: /\btinnitus\b/,
    expansions: ["ringing in the ears", "subjective tinnitus"]
  },
  {
    match: /\bvertigo\b/,
    expansions: ["vestibular vertigo", "dizziness vestibular disorder"]
  },
  {
    match: /\botitis media\b/,
    expansions: ["middle ear infection", "acute otitis media"]
  },
  {
    match: /\bsudden hearing loss\b|\bssnhl\b/,
    expansions: ["sudden sensorineural hearing loss", "SSNHL"]
  },
  {
    match: /\bsinusitis\b/,
    expansions: ["rhinosinusitis", "chronic rhinosinusitis"]
  },
  {
    match: /\bnasal polyps?\b/,
    expansions: ["chronic rhinosinusitis with nasal polyps", "sinonasal polyposis"]
  },
  {
    match: /\bepistaxis\b|\bnosebleed\b/,
    expansions: ["nosebleed", "nasal bleeding"]
  },
  {
    match: /\bseptoplasty\b/,
    expansions: ["deviated septum surgery", "septal deviation surgery"]
  },
  {
    match: /\brhinoplasty\b/,
    expansions: ["nasal reshaping surgery", "cosmetic nasal surgery"]
  }
];

const FAMILY_EXPANSIONS: Record<TopicFamily, string[]> = {
  "general-ent": ["otorhinolaryngology"],
  otology: ["otologic", "audiologic"],
  rhinology: ["sinonasal", "nasal obstruction"],
  laryngology: ["airway evaluation", "voice disorder"],
  "head-neck-surgery": ["operative management", "postoperative outcomes"]
};

function dedupe(values: string[]): string[] {
  return values.filter(
    (value, index, array) =>
      array.findIndex((candidate) => candidate.toLowerCase() === value.toLowerCase()) === index
  );
}

export function buildSearchQueries(query: string, topicFamilies: TopicFamily[]): string[] {
  const normalizedQuery = query.toLowerCase();
  const expansions = QUERY_EXPANSIONS.flatMap((entry) =>
    entry.match.test(normalizedQuery) ? entry.expansions : []
  );
  const familyExpansions = topicFamilies.flatMap((family) => FAMILY_EXPANSIONS[family] ?? []);

  return dedupe([query, ...expansions, ...familyExpansions]).slice(0, 4);
}
