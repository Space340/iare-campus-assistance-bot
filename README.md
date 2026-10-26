# Iare Campus Assistance Bot

i want you to design the ui of my app in a very professional and production ready dashboard also can you improve the backend by making the  system to use all the information from the iare official website process it and answer the question and aslo to  a get live updates from the official website of iare i will give you the github link and project files in my next message

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://iare-campus-assistance-bot.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4abde346-90cf-43df-9f3e-d3834381f0a2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Whole-site index

The assistant answers from a Postgres index of `iare.ac.in` pages and PDFs, plus live pages fetched per question.

- **Sync endpoint:** `POST /api/public/hooks/sync-site` with `Authorization: Bearer <LOVABLE_CRON_SECRET>`. Each call advances the crawl for up to ~25 seconds. Call it every 5-10 minutes until the Site Crawler page shows **Complete**; after that it re-crawls the site once a day and retries failed pages.
- **Scheduling:** use Lovable's managed cron, or add the repository secrets `SYNC_URL` and `CRON_SECRET` and let `.github/workflows/sync-site.yml` do it.
- **Required server secrets:** `LOVABLE_API_KEY`, `FIRECRAWL_API_KEY` (website reader), `SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_CRON_SECRET`.
- **Monitoring:** the **Site Crawler** page shows pages found, read, waiting and failed, last refresh times, and every unread source with its reason.
- Sign-in portals (e.g. `samvidha.iare.ac.in`) and robots-disallowed pages are out of scope by design.
