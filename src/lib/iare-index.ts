export function canonicalIareUrl(raw: string, base = 'https://www.iare.ac.in/'): string | null {
  try {
    const url = new URL(raw, base);
    if (!['iare.ac.in', 'www.iare.ac.in'].includes(url.hostname) || !['https:', 'http:'].includes(url.protocol)) return null;
    url.protocol = 'https:';
    url.hostname = 'www.iare.ac.in';
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    return url.toString();
  } catch { return null; }
}

export function sourceKind(url: string) {
  return /\.pdf(?:$|\?)/i.test(url) ? 'pdf' : 'page';
}

export function isDocumentUrl(url: string) {
  return !/\.(?:png|jpe?g|gif|svg|webp|ico|css|js|mp4|mp3|woff2?|ttf|zip)(?:$|\?)/i.test(url) && !/\/(robots\.txt|sitemap\.xml)$/.test(url);
}

export function chunkText(text: string, size = 3500): string[] {
  const chunks: string[] = [];
  for (let offset = 0; offset < text.length; offset += size - 350) chunks.push(text.slice(offset, offset + size));
  return chunks;
}

export function evidenceExcerpt(text: string, question: string, size = 6000) {
  if (text.length <= size) return text;
  const terms = question.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const chunks = chunkText(text, size);
  return chunks.map(content => ({ content, score: terms.reduce((n, term) => n + (content.toLowerCase().includes(term) ? 1 : 0), 0) })).sort((a,b) => b.score-a.score)[0]?.content ?? text.slice(0,size);
}