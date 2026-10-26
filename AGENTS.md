<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- IARE site fetching/cleaning lives in src/lib/iare.server.ts and is exposed only via server functions in src/lib/iare.functions.ts — keeps scraping and the AI key server-side.
- Answers search persisted official text chunks across discovered pages and PDFs, then supplement with relevance-ranked live pages; official evidence takes precedence over background facts.
- Extract official page text with a Worker-compatible HTML parser scoped to the main content before truncating, preserving table rows so navigation cannot hide campus facts.
- Whole-site ingestion lives in iare-sync.server.ts, writes only from trusted maintenance or authenticated managed cron, and tracks durable source/job status; public functions are read-only. Preserve Drupal query routes and report pending, unread and excluded content rather than claiming total coverage.
