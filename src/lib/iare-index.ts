// The site address is built from parts so it can never be auto-converted into a link when copied.
const HOST = ["www", "iare", "ac", "in"].join(".");
const BARE_HOST = ["iare", "ac", "in"].join(".");
const SITE = `https://${HOST}/`;

export function canonicalIareUrl(raw: string, base = SITE): string | null {
  try {
    const url = new URL(raw, base);
    if (![BARE_HOST, HOST].includes(url.hostname) || !["https:", "http:"].includes(url.protocol))
      return null;
    url.protocol = "https:";
    url.hostname = HOST;
    url.hash = "";
    for (const key of [...url.searchParams.keys()])
      if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    // URLSearchParams re-encodes "/" as %2F, which turns Drupal ?q=pages/x routes into different URLs.
    // Rebuild the query so path-like values stay readable and match the site's own links.
    const query = [...url.searchParams.entries()]
      .map(([k, v]) =>
        v === "" && !raw.includes(`${k}=`)
          ? encodeURIComponent(k)
          : `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%2F/gi, "/")}`,
      )
      .join("&");
    url.search = query ? `?${query}` : "";
    return url.toString();
  } catch {
    return null;
  }
}

export function sourceKind(url: string) {
  return /\.pdf(?:$|\?)/i.test(url) ? "pdf" : "page";
}

export function isDocumentUrl(url: string) {
  return (
    !/\.(?:png|jpe?g|gif|svg|webp|ico|css|js|mp4|mp3|woff2?|ttf|zip)(?:$|\?)/i.test(url) &&
    !/\/(robots\.txt|sitemap\.xml)$/.test(url)
  );
}

export function chunkText(text: string, size = 3500): string[] {
  const chunks: string[] = [];
  for (let offset = 0; offset < text.length; offset += size - 350)
    chunks.push(text.slice(offset, offset + size));
  return chunks;
}

export function evidenceExcerpt(text: string, question: string, size = 6000) {
  if (text.length <= size) return text;
  const terms = question.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const chunks = chunkText(text, size);
  return (
    chunks
      .map((content) => ({
        content,
        score: terms.reduce((n, term) => n + (content.toLowerCase().includes(term) ? 1 : 0), 0),
      }))
      .sort((a, b) => b.score - a.score)[0]?.content ?? text.slice(0, size)
  );
}

export type CoverageSummary = {
  discovered: number;
  indexed: number;
  pending: number;
  failed: number;
  unsupported: number;
  documents: number;
  lastFetchedAt: string | null;
};

/** Turns raw counts into what the dashboard shows. "Complete" is only claimed when nothing is waiting or running. */
export function coverageStats(summary: CoverageSummary, phase?: string | null) {
  const inProgress = Math.max(
    0,
    summary.discovered - summary.indexed - summary.pending - summary.failed - summary.unsupported,
  );
  const unread = summary.pending + summary.failed + summary.unsupported + inProgress;
  const percent = summary.discovered
    ? Math.round((summary.indexed / summary.discovered) * 1000) / 10
    : 0;
  const complete =
    summary.discovered > 0 && summary.pending === 0 && inProgress === 0 && phase === "processed";
  const status =
    summary.discovered === 0
      ? "not_started"
      : phase === "blocked"
        ? "blocked"
        : complete
          ? "complete"
          : "in_progress";
  return { inProgress, unread, percent, complete, status } as const;
}
