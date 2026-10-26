ALTER TABLE public.iare_sync_state ADD COLUMN IF NOT EXISTS phase text NOT NULL DEFAULT 'not_started';
ALTER TABLE public.iare_sync_state ADD COLUMN IF NOT EXISTS scope_note text NOT NULL DEFAULT 'Public iare.ac.in pages and documents; excludes sign-in portals and robots-disallowed content.';
CREATE TABLE public.iare_crawl_jobs (id text PRIMARY KEY, kind text NOT NULL DEFAULT 'crawl', cursor text, status text NOT NULL DEFAULT 'scraping', created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.iare_crawl_jobs TO service_role;
ALTER TABLE public.iare_crawl_jobs ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.iare_chunks (source_url text NOT NULL REFERENCES public.iare_sources(url) ON DELETE CASCADE, ordinal integer NOT NULL, content text NOT NULL, title text NOT NULL DEFAULT '', search_vector tsvector GENERATED ALWAYS AS (setweight(to_tsvector('english', title),'A') || setweight(to_tsvector('english', content),'B')) STORED, PRIMARY KEY(source_url,ordinal));
GRANT SELECT ON public.iare_chunks TO anon, authenticated;
GRANT ALL ON public.iare_chunks TO service_role;
ALTER TABLE public.iare_chunks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public official text is readable" ON public.iare_chunks FOR SELECT TO anon,authenticated USING(true);
CREATE INDEX iare_chunks_search_idx ON public.iare_chunks USING gin(search_vector);
CREATE OR REPLACE FUNCTION public.search_iare_sources(question text) RETURNS TABLE(url text,title text,content text,status text,fetched_at timestamptz) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH query AS (SELECT to_tsquery('english',string_agg(quote_literal(word),' | ')) AS q FROM unnest(tsvector_to_array(to_tsvector('english',question))) word), ranked AS (SELECT c.source_url,c.content,ts_rank_cd(c.search_vector,query.q) AS rank FROM public.iare_chunks c CROSS JOIN query WHERE c.search_vector @@ query.q), best AS (SELECT DISTINCT ON(source_url) source_url,content,rank FROM ranked ORDER BY source_url,rank DESC)
SELECT s.url,s.title,b.content,s.status,s.fetched_at FROM best b JOIN public.iare_sources s ON s.url=b.source_url WHERE s.status='indexed' ORDER BY b.rank DESC LIMIT 8;
$$;
GRANT EXECUTE ON FUNCTION public.search_iare_sources(text) TO anon,authenticated,service_role;