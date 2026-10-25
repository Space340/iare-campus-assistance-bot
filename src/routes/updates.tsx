import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { UpdatesList } from "@/components/UpdatesList";
import { getLiveUpdates } from "@/lib/iare.functions";

export const Route = createFileRoute("/updates")({
  head: () => ({
    meta: [
      { title: "Live Updates — IARE Campus Assistant" },
      { name: "description", content: "Latest notices, admissions, exam and event links pulled live from iare.ac.in." },
      { property: "og:title", content: "IARE Live Updates" },
      { property: "og:description", content: "Latest notices and announcements from the official IARE website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UpdatesPage,
});

function UpdatesPage() {
  const fetchUpdates = useServerFn(getLiveUpdates);
  const q = useQuery({ queryKey: ["updates"], queryFn: () => fetchUpdates(), refetchInterval: 10 * 60 * 1000 });
  const [cat, setCat] = useState("All");
  const items = q.data?.updates ?? [];
  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = cat === "All" ? items : items.filter((i) => i.category === cat);

  return (
    <AppShell>
      <PageHeader
        title="Live Updates"
        subtitle={
          q.data ? `Checked iare.ac.in at ${new Date(q.data.fetchedAt).toLocaleTimeString()} · refreshes every 10 minutes` : "Checking iare.ac.in…"
        }
        actions={
          <button
            onClick={() => q.refetch()}
            disabled={q.isFetching}
            className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        }
      />
      <div className="space-y-5 p-4 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["Total items", items.length],
            ["Documents", items.filter((i) => i.kind === "pdf").length],
            ["Categories", cats.length - 1],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl border bg-card p-5 shadow-[var(--shadow-card)]">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{l}</p>
              <p className="mt-2 font-display text-3xl font-semibold">{v}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                cat === c ? "bg-primary text-primary-foreground" : "border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
          {q.isLoading ? (
            <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : q.data && !q.data.ok ? (
            <p className="p-8 text-center text-sm text-muted-foreground">The IARE website couldn't be reached. Try refreshing shortly.</p>
          ) : (
            <UpdatesList items={shown} />
          )}
        </div>
      </div>
    </AppShell>
  );
}
