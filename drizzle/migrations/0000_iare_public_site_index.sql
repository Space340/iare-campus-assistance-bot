CREATE TABLE public.iare_sources (
 url text PRIMARY KEY,
 title text NOT NULL DEFAULT '',
 kind text NOT NULL DEFAULT 'page',
 status text NOT NULL DEFAULT 'pending',
 content text NOT NULL DEFAULT '',
 error text,
 discovered_at timestamptz NOT NULL DEFAULT now(),
 fetched_at timestamptz,
 search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', title || ' ' || content)) STORED
);
GRANT SELECT ON public.iare_sources TO anon, authenticated;
GRANT ALL ON public.iare_sources TO service_role;
ALTER TABLE public.iare_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public official sources are readable" ON public.iare_sources FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX iare_sources_search_idx ON public.iare_sources USING gin(search_vector);
CREATE INDEX iare_sources_status_idx ON public.iare_sources(status, fetched_at);
CREATE TABLE public.iare_sync_state (
 id text PRIMARY KEY,
 last_discovery_at timestamptz,
 last_batch_at timestamptz,
 paused boolean NOT NULL DEFAULT false,
 error text
);
GRANT SELECT ON public.iare_sync_state TO anon, authenticated;
GRANT ALL ON public.iare_sync_state TO service_role;
ALTER TABLE public.iare_sync_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public crawl status" ON public.iare_sync_state FOR SELECT TO anon, authenticated USING (true);
CREATE FUNCTION public.search_iare_sources(question text) RETURNS TABLE(url text, title text, content text, status text, fetched_at timestamptz) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT s.url, s.title, s.content, s.status, s.fetched_at FROM public.iare_sources s
 WHERE s.search_vector @@ websearch_to_tsquery('english', question)
 ORDER BY ts_rank_cd(s.search_vector, websearch_to_tsquery('english', question)) DESC
 LIMIT 8;
$$;
GRANT EXECUTE ON FUNCTION public.search_iare_sources(text) TO anon, authenticated, service_role;
CREATE FUNCTION public.iare_coverage() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT jsonb_build_object('discovered',count(*),'indexed',count(*) FILTER (WHERE status='indexed'),'pending',count(*) FILTER (WHERE status='pending'),'failed',count(*) FILTER (WHERE status='failed'),'unsupported',count(*) FILTER (WHERE status='unsupported'),'documents',count(*) FILTER (WHERE kind='pdf'),'lastFetchedAt',max(fetched_at)) FROM public.iare_sources;
$$;
GRANT EXECUTE ON FUNCTION public.iare_coverage() TO anon, authenticated, service_role;