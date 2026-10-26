import { createFileRoute } from "@tanstack/react-router";

// Called on a schedule with `Authorization: Bearer <LOVABLE_CRON_SECRET>`.
async function handle(request: Request) {
  const { authenticateCronRequest } = await import("@/integrations/supabase/cron-auth");
  const denied = await authenticateCronRequest(request);
  if (denied) return denied;
  try {
    const { runSyncWithin } = await import("@/lib/iare-sync.server");
    const result = await runSyncWithin();
    return Response.json({ ok: true, ...result });
  } catch (e) {
    console.error("sync-site failed", e);
    return Response.json({ ok: false, error: "Sync step failed; see server logs" }, { status: 502 });
  }
}

export const Route = createFileRoute("/api/public/hooks/sync-site")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      GET: ({ request }) => handle(request),
    },
  },
});
