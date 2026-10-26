import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  FileText,
  Globe,
  Loader2,
  Play,
  XCircle,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { getSiteCoverage, runCrawl } from "@/lib/iare.functions";
import { coverageStats } from "@/lib/iare-index";

export const Route = createFileRoute("/crawler")({
  head: () => ({
    meta: [
      { title: "Site Crawler — IARE Campus Assistant" },
      {
        name: "description",
        content:
          "Whole-site coverage of iare.ac.in and a test of which pages the assistant reads for a question.",
      },
      { property: "og:title", content: "IARE Site Crawler Diagnostics" },
      {
        property: "og:description",
        content:
          "See how much of iare.ac.in has been read, what is unread, and when it was last refreshed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CrawlerPage,
});

type Result = Awaited<ReturnType<typeof runCrawl>>;

const STATUS = {
  not_started: {
    label: "Not started",
    tone: "bg-muted text-muted-foreground",
    note: "The site index has not been built yet. Run the scheduled sync to begin crawling iare.ac.in.",
  },
  in_progress: {
    label: "In progress",
    tone: "bg-primary/10 text-primary",
    note: "Crawling is under way. Answers use whatever is indexed so far plus live pages.",
  },
  blocked: {
    label: "Sync blocked",
    tone: "bg-destructive/10 text-destructive",
    note: "The last sync step failed. Check the server logs; indexing resumes automatically once the problem is fixed.",
  },
  complete: {
    label: "Complete",
    tone: "bg-success/15 text-success",
    note: "Every discovered public page and document has been processed. Anything unread is listed below.",
  },
} as const;

const ago = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

function Coverage() {
  const fetchCoverage = useServerFn(getSiteCoverage);
  const q = useQuery({
    queryKey: ["coverage"],
    queryFn: () => fetchCoverage(),
    refetchInterval: 30_000,
  });

  if (q.isLoading)
    return (
      <div className="flex items-center gap-2 rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading coverage…
      </div>
    );
  if (q.isError || !q.data)
    return (
      <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive">
        <AlertTriangle className="h-4 w-4" /> Coverage information is unavailable right now.
      </div>
    );

  const { summary, state, unread } = q.data;
  const stats = coverageStats(summary, state?.phase);
  const status = STATUS[stats.status];
  const cards = [
    { label: "Pages & documents found", value: summary.discovered, icon: Globe },
    { label: "Read and searchable", value: summary.indexed, icon: CheckCircle2 },
    { label: "Waiting or running", value: summary.pending + stats.inProgress, icon: CircleDashed },
    { label: "Could not be read", value: summary.failed + summary.unsupported, icon: XCircle },
    { label: "PDF documents", value: summary.documents, icon: FileText },
  ];

  return (
    <section className="space-y-4">
      <div className="rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Whole-site coverage</h2>
            <p className="mt-1 text-sm text-muted-foreground">{status.note}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${status.tone}`}>
            {status.label}
          </span>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{stats.percent}% of discovered sources read</span>
            <span>{stats.unread.toLocaleString()} unread</span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={stats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
        <dl className="mt-4 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
          <div>
            <dt className="font-medium text-foreground">Last page read</dt>
            <dd>{ago(summary.lastFetchedAt)}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Last full site scan</dt>
            <dd>{ago(state?.last_discovery_at)}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Last sync step</dt>
            <dd>{ago(state?.last_batch_at)}</dd>
          </div>
        </dl>
        {state?.scope_note && (
          <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
            Scope: {state.scope_note}
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border bg-card p-4 shadow-[var(--shadow-card)]">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <p className="mt-2 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
        <div className="border-b px-5 py-3">
          <h3 className="text-sm font-semibold">Unread sources</h3>
          <p className="text-xs text-muted-foreground">
            {unread.length
              ? `Showing ${unread.length} of ${stats.unread.toLocaleString()}`
              : "Nothing is waiting or failing."}
          </p>
        </div>
        {unread.length > 0 && (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted/80 text-muted-foreground backdrop-blur">
                <tr>
                  <th className="px-5 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {unread.map((u) => (
                  <tr key={u.url}>
                    <td className="max-w-xs truncate px-5 py-2">
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        {u.title || u.url}
                      </a>
                    </td>
                    <td className="px-3 py-2 uppercase">{u.kind}</td>
                    <td className="px-3 py-2 capitalize">{u.status}</td>
                    <td className="px-5 py-2 text-muted-foreground">
                      {u.error ??
                        (u.status === "pending" || u.status === "queued"
                          ? "Waiting to be read"
                          : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function CrawlerPage() {
  const crawl = useServerFn(runCrawl);
  const [query, setQuery] = useState("Where is the college located?");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  async function go() {
    setBusy(true);
    setFailed(false);
    try {
      setResults(await crawl({ data: { query } }));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Site Crawler"
        subtitle="How much of iare.ac.in the assistant has read, and which pages it uses for a question."
      />
      <div className="space-y-5 p-4 lg:p-8">
        <Coverage />
        <div>
          <h2 className="mb-2 text-base font-semibold">Retrieval test</h2>
          <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-[var(--shadow-card)] sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && query.trim() && !busy && go()}
              aria-label="Question to test"
              className="flex-1 rounded-lg border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={go}
              disabled={busy || !query.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{" "}
              Run crawl
            </button>
          </div>
        </div>
        {failed && (
          <p className="text-sm text-destructive">The test could not run. Please try again.</p>
        )}
        {results?.length === 0 && (
          <p className="text-sm text-muted-foreground">No pages matched that question.</p>
        )}
        {results?.map((r) => (
          <div
            key={r.url}
            className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
              <div className="flex items-center gap-2">
                {r.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive" />
                )}
                <span className="font-medium">{r.title}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {r.chars.toLocaleString()} characters · {r.ms} ms
              </span>
            </div>
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="block px-5 pt-3 text-xs text-primary hover:underline"
            >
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
