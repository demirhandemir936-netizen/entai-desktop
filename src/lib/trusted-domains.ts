const TRUSTED_DOMAINS = [
  "wikipedia.org",
  "wikimedia.org",
  "mediawiki.org",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "duckduckgo.com",
  "nih.gov",
  "ncbi.nlm.nih.gov",
  "pubmed.ncbi.nlm.nih.gov",
  "pmc.ncbi.nlm.nih.gov",
  "europepmc.org",
  "ebi.ac.uk",
  "medlineplus.gov",
  "cdc.gov",
  "who.int",
  "nhs.uk",
  "mayoclinic.org",
  "msdmanuals.com"
];

export function isTrustedDomain(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();

    return TRUSTED_DOMAINS.some((domain) => {
      return hostname === domain || hostname.endsWith(`.${domain}`);
    });
  } catch {
    return false;
  }
}

export function filterTrustedUrls<T extends { url: string }>(items: T[]): T[] {
  return items.filter((item) => isTrustedDomain(item.url));
}

export function filterTrustedStringUrls(urls: string[]): string[] {
  return urls.filter((url) => isTrustedDomain(url));
}
