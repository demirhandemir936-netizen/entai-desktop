export async function fetchWithTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = 8_000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request timed out. Please try again.");
    }

    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function safeFetchJson<T>(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = 8_000
): Promise<T | null> {
  const response = await fetchWithTimeout(input, init, timeoutMs);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function safeFetchText(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = 8_000
): Promise<string | null> {
  const response = await fetchWithTimeout(input, init, timeoutMs);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  return response.text();
}
