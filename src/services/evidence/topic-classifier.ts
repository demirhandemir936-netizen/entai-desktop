import { TopicFamily } from "@/types/search";

const FAMILY_KEYWORDS: Array<{ family: TopicFamily; keywords: string[] }> = [
  {
    family: "otology",
    keywords: [
      "tinnitus",
      "hearing",
      "ear",
      "otitis",
      "vertigo",
      "dizziness",
      "vestibular",
      "mniere",
      "meniere",
      "labyrinth",
      "ssnhl"
    ]
  },
  {
    family: "rhinology",
    keywords: [
      "sinus",
      "sinusitis",
      "nasal",
      "nose",
      "epistaxis",
      "rhinitis",
      "septum",
      "septal",
      "polyps",
      "polyp"
    ]
  },
  {
    family: "laryngology",
    keywords: [
      "larynx",
      "laryngeal",
      "voice",
      "vocal",
      "hoarseness",
      "throat",
      "swallow",
      "dysphagia"
    ]
  },
  {
    family: "head-neck-surgery",
    keywords: [
      "rhinoplasty",
      "septoplasty",
      "surgery",
      "postoperative",
      "nasal obstruction",
      "deviated septum"
    ]
  }
];

export function classifyTopicFamilies(query: string): TopicFamily[] {
  const normalizedQuery = query.toLowerCase();
  const matches = FAMILY_KEYWORDS.filter(({ keywords }) =>
    keywords.some((keyword) => normalizedQuery.includes(keyword))
  ).map(({ family }) => family);

  return matches.length > 0 ? matches : ["general-ent"];
}
