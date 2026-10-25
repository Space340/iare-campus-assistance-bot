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
- Answers combine a curated verified knowledge base with relevance-ranked live pages, prioritizing building and tour sources for infrastructure questions; pages are cached in-memory for 15 min to avoid hammering iare.ac.in.
- Extract official page text with a Worker-compatible HTML parser scoped to the main content before truncating, preserving table rows so navigation cannot hide campus facts.
