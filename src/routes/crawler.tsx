import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2, Loader2, Play, XCircle } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { runCrawl } from "@/lib/iare.functions";

export const Route = createFileRoute("/crawler")({
  head: () => ({
    meta: [
      { title: "Site Crawler — IARE Campus Assistant" },
      { name: "description", content: "Test which official IARE pages the assistant reads for a question." },
      { property: "og:title", content: "IARE Site Crawler Diagnostics" },
      { property: "og:description", content: "See which iare.ac.in pages are read and what content is extracted." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CrawlerPage,
});

type Result = Awaited<ReturnType<typeof runCrawl>>;

function CrawlerPage() {
  const crawl = useServerFn(runCrawl);
  const [query, setQuery] = useState("Where is the college located?");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result | null>(null);

  async function go() {
    setBusy(true);
    try {
      setResults(await crawl({ data: { query } }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader title="Site Crawler" subtitle="Check which official IARE pages are read for a question and what's extracted." />
      <div className="space-y-5 p-4 lg:p-8">
        <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-[var(--shadow-card)] sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={go}
            disabled={busy || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Run crawl
          </button>
        </div>
        {results?.map((r) => (
          <div key={r.url} className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
              <div className="flex items-center gap-2">
                {r.ok ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-destructive" />}
                <span className="font-medium">{r.title}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {r.chars.toLocaleString()} characters · {r.ms} ms
              </span>
            </div>
            <a href={r.url} target="_blank" rel="noreferrer" className="block px-5 pt-3 text-xs text-primary hover:underline">
              {r.url}
            </a>
            <pre className="m-5 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 text-xs text-muted-foreground">
              {r.ok ? r.text || "(no text)" : "Couldn't reach this page."}
            </pre>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
