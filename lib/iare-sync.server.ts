import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { canonicalIareUrl, chunkText, isDocumentUrl, sourceKind } from "./iare-index";
import { PAGES } from "./iare.server";

const gateway = "https://connector-gateway.lovable.dev/firecrawl";
const REFRESH_MS = 24 * 60 * 60 * 1000; // re-crawl the whole site once a day
const BATCH_SIZE = 20;
type Document = {
  markdown?: string;
  links?: string[];
  metadata?: { sourceURL?: string; url?: string; title?: string; statusCode?: number };
};
type ProviderResult = {
  success?: boolean;
  id?: string;
  status?: string;
  next?: string;
  data?: Document[] | Document;
  links?: { url: string; title?: string }[];
  total?: number;
  completed?: number;
  error?: string;
};

export async function firecrawl(path: string, body?: object): Promise<ProviderResult> {
  const key = process.env["LOVABLE_API_KEY"];
  const connection = process.env["FIRECRAWL_API_KEY"];
  if (!key || !connection) throw new Error("Website reader not configured");
  const response = await fetch(`${gateway}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "X-Connection-Api-Key": connection,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`Website reader failed [${response.status}]: ${detail}`);
    throw new Error(`Website reader failed [${response.status}]: ${detail}`);
  }
  const result = (await response.json()) as ProviderResult;
  if (result.success === false) throw new Error(result.error ?? "Website reader failed");
  return result;
}

async function check<T>(promise: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const result = await promise;
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function discover(links: { url: string; title?: string }[]) {
  const rows = new Map<string, { url: string; title: string; kind: string }>();
  for (const link of links) {
    const url = canonicalIareUrl(link.url);
    if (url && isDocumentUrl(url))
      rows.set(url, {
        url,
        title: link.title ?? decodeURI(url.split("?q=")[1] ?? url.split("/").pop() ?? url),
        kind: sourceKind(url),
      });
  }
  const values = [...rows.values()];
  for (let i = 0; i < values.length; i += 200)
    await check(
      db
        .from("iare_sources")
        .upsert(values.slice(i, i + 200), { onConflict: "url", ignoreDuplicates: true }),
    );
}

async function saveDocument(doc: Document) {
  const url = canonicalIareUrl(doc.metadata?.sourceURL ?? doc.metadata?.url ?? "");
  if (!url || !isDocumentUrl(url)) return;
  await discover(
    (doc.links ?? []).map((url) => ({ url: new URL(url, doc.metadata?.sourceURL).toString() })),
  );
  const text = doc.markdown ?? "";
  const title = doc.metadata?.title ?? url;
  const ok = text.trim().length > 0 && (doc.metadata?.statusCode ?? 200) < 400;
  await check(
    db
      .from("iare_sources")
      .upsert({
        url,
        title,
        kind: sourceKind(url),
        content: text,
        status: ok ? "indexed" : "failed",
        error: ok ? null : "No readable text or upstream HTTP failure",
        fetched_at: new Date().toISOString(),
      }),
  );
  await check(db.from("iare_chunks").delete().eq("source_url", url));
  if (ok) {
    const rows = chunkText(text).map((content, ordinal) => ({
      source_url: url,
      ordinal,
      content,
      title,
    }));
    for (let i = 0; i < rows.length; i += 100)
      await check(db.from("iare_chunks").insert(rows.slice(i, i + 100)));
  }
}

export async function startSiteIndex() {
  const map = await firecrawl("/v2/map", {
    url: "https://www.iare.ac.in/",
    limit: 10000,
    includeSubdomains: false,
  });
  await discover([
    ...(map.links ?? []),
    ...Object.values(PAGES),
    { url: "https://www.iare.ac.in/?q=sitemap" },
  ]);
  const crawl = await firecrawl("/v2/crawl", {
    url: "https://www.iare.ac.in/",
    limit: 10000,
    crawlEntireDomain: true,
    allowSubdomains: false,
    allowExternalLinks: false,
    ignoreQueryParameters: false,
    ignoreRobotsTxt: false,
    delay: 10,
    maxConcurrency: 1,
    scrapeOptions: { formats: ["markdown", "links"], parsers: ["pdf"], onlyMainContent: true },
  });
  if (!crawl.id) throw new Error("Website reader did not create a crawl job");
  await check(db.from("iare_crawl_jobs").insert({ id: crawl.id, kind: "crawl" }));
  await check(
    db
      .from("iare_sync_state")
      .upsert({
        id: "site",
        phase: "crawling",
        last_discovery_at: new Date().toISOString(),
        error: null,
      }),
  );
  return crawl.id;
}

function nextPath(next: string, kind: string, id: string) {
  const parsed = new URL(next, "https://api.firecrawl.dev");
  const prefix = kind === "crawl" ? `/v2/crawl/${id}` : `/v2/batch/scrape/${id}`;
  if (!parsed.pathname.startsWith(prefix)) throw new Error("Unexpected crawl pagination path");
  return `${parsed.pathname}${parsed.search}`;
}

export async function syncSiteIndex() {
  try {
    const state = await check(
      db
        .from("iare_sync_state")
        .select("phase,paused,last_discovery_at")
        .eq("id", "site")
        .maybeSingle(),
    );
    if (state?.paused) return { paused: true };
    const jobs = await check(
      db.from("iare_crawl_jobs").select("*").eq("status", "scraping").order("created_at").limit(1),
    );
    const job = jobs?.[0];
    if (!job) {
      if (!state) return { id: await startSiteIndex() };
      const pending = await check(
        db.from("iare_sources").select("url").eq("status", "pending").limit(BATCH_SIZE),
      );
      if (!pending?.length) {
        const last = state.last_discovery_at ? Date.parse(state.last_discovery_at) : 0;
        if (Date.now() - last > REFRESH_MS) {
          // Scheduled refresh: retry earlier failures and re-crawl so changed pages and new notices are picked up.
          await check(db.from("iare_sources").update({ status: "pending" }).eq("status", "failed"));
          return { refreshing: true, id: await startSiteIndex() };
        }
        await check(
          db
            .from("iare_sync_state")
            .update({ phase: "processed", last_batch_at: new Date().toISOString(), error: null })
            .eq("id", "site"),
        );
        return { processed: true };
      }
      const batch = await firecrawl("/v2/batch/scrape", {
        urls: pending.map((s) => s.url),
        formats: ["markdown", "links"],
        parsers: ["pdf"],
        maxConcurrency: 1,
      });
      if (!batch.id) throw new Error("Missing batch job");
      await check(db.from("iare_crawl_jobs").insert({ id: batch.id, kind: "batch" }));
      // 'queued' keeps these URLs out of the next pending selection while the batch runs.
      await check(
        db
          .from("iare_sources")
          .update({ status: "queued" })
          .in(
            "url",
            pending.map((s) => s.url),
          )
          .eq("status", "pending"),
      );
      await check(db.from("iare_sync_state").update({ phase: "crawling" }).eq("id", "site"));
      return { started: true, queued: pending.length };
    }
    const path = job.cursor
      ? nextPath(job.cursor, job.kind, job.id)
      : job.kind === "crawl"
        ? `/v2/crawl/${job.id}`
        : `/v2/batch/scrape/${job.id}`;
    const result = await firecrawl(path);
    for (const doc of Array.isArray(result.data) ? result.data : []) await saveDocument(doc);
    const terminal =
      ["completed", "failed", "cancelled"].includes(result.status ?? "") && !result.next;
    if (terminal && job.kind === "batch") {
      // Anything the provider never returned must show up as unread rather than staying pending forever.
      await check(
        db
          .from("iare_sources")
          .update({ status: "failed", error: "Not returned by the website reader" })
          .eq("status", "queued"),
      );
    }
    await check(
      db
        .from("iare_crawl_jobs")
        .update({
          cursor: result.next ?? null,
          status: terminal ? (result.status ?? "failed") : "scraping",
        })
        .eq("id", job.id),
    );
    if (result.status === "failed" || result.status === "cancelled")
      throw new Error("Website crawl did not complete");
    await check(
      db
        .from("iare_sync_state")
        .update({ phase: "crawling", last_batch_at: new Date().toISOString(), error: null })
        .eq("id", "site"),
    );
    return {
      status: result.status,
      completed: result.completed,
      total: result.total,
      saved: Array.isArray(result.data) ? result.data.length : 0,
    };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await db.from("iare_sync_state").upsert({ id: "site", phase: "blocked", error });
    throw e;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs sync steps back to back until the time budget is spent or there is nothing left to do. */
export async function runSyncWithin(budgetMs = 25_000) {
  const started = Date.now();
  let steps = 0;
  let last: Awaited<ReturnType<typeof syncSiteIndex>> | undefined;
  while (Date.now() - started < budgetMs) {
    last = await syncSiteIndex();
    steps++;
    if ("paused" in last || "processed" in last) break;
    const idle = "saved" in last && last.saved === 0;
    if (idle) await sleep(4000); // crawl still running provider-side; avoid hammering it
  }
  return { steps, last, ms: Date.now() - started };
}
