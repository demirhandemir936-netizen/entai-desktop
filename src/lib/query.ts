import { AskQueryPayload } from "@/types/search";
import { normalizeQuery } from "@/lib/normalize-query";
import { getSensitiveQueryWarning } from "@/lib/sensitive-query-detector";

const MAX_QUERY_LENGTH = 200;

export function validateQuery(rawQuery: string): AskQueryPayload {
  if (!rawQuery.trim()) {
    throw new Error("Query cannot be empty.");
  }

  if (rawQuery.length > MAX_QUERY_LENGTH) {
    throw new Error(`Query must be ${MAX_QUERY_LENGTH} characters or fewer.`);
  }

  return {
    originalQuery: rawQuery,
    normalizedQuery: normalizeQuery(rawQuery)
  };
}

export function getPrivacyWarning(query: string): string | null {
  return getSensitiveQueryWarning(query);
}
