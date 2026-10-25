// Server-only: fetches and cleans pages from the official IARE website.
import { parseHTML } from "linkedom";

const BASE = "https://www.iare.ac.in/";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export type Source = { title: string; url: string };

const PAGE_LIST = {
  home: { title: "Homepage", url: BASE, keywords: [] },
  phone: { title: "Phone Directory", url: `${BASE}?q=Phone-Directory`, keywords: ["phone", "contact", "number", "call", "email"] },
  contact: { title: "Contact Us", url: `${BASE}?q=contact-us`, keywords: ["where", "location", "address", "map", "situated", "contact", "reach"] },
  faculty: { title: "Eminent Faculties", url: `${BASE}?q=Eminent_Professors`, keywords: ["faculty", "professor", "staff", "teacher"] },
  aiml: { title: "CSE (AI & ML)", url: `${BASE}?q=pages/cse-artificial-intelligence-and-machine-learning`, keywords: ["aiml", "ai & ml", "ai&ml", "machine learning", "artificial intelligence"] },
  cse: { title: "Computer Science and Engineering", url: `${BASE}?q=pages/computer-science-and-engineering`, keywords: ["cse", "computer science"] },
  ds: { title: "CSE (Data Science)", url: `${BASE}?q=pages/cse-data-science`, keywords: ["data science"] },
  cyber: { title: "CSE (Cyber Security)", url: `${BASE}?q=pages/computer-science-and-engineering-cyber-security`, keywords: ["cyber"] },
  it: { title: "Information Technology", url: `${BASE}?q=pages/information-technology`, keywords: [" it ", "information technology"] },
  ece: { title: "ECE", url: `${BASE}?q=pages/electronics-and-communication-engineering`, keywords: ["ece", "electronics and communication"] },
  eee: { title: "EEE", url: `${BASE}?q=pages/electrical-and-electronics-engineering`, keywords: ["eee", "electrical"] },
  mech: { title: "Mechanical Engineering", url: `${BASE}?q=pages/mechanical-engineering`, keywords: ["mech"] },
  civil: { title: "Civil Engineering", url: `${BASE}?q=pages/civil-engineering`, keywords: ["civil"] },
  aero: { title: "Aeronautical Engineering", url: `${BASE}?q=pages/aeronautical-engineering`, keywords: ["aero"] },
  fees: { title: "Fee Structure", url: `${BASE}?q=pages/fee-structure`, keywords: ["fee", "tuition", "cost", "payment", "price"] },
  placements: { title: "Placements", url: `${BASE}?q=pages/placements`, keywords: ["placement", "package", "salary", "recruit", "job", "company", "lpa"] },
  exams: { title: "Examinations", url: `${BASE}?q=basicpage/examinations-home`, keywords: ["exam", "result", "hall ticket", "timetable", "semester"] },
  calendar: { title: "Academic Calendar", url: `${BASE}?q=pages/iare-academic-calendar`, keywords: ["calendar", "holiday", "schedule", "academic year"] },
  principal: { title: "Principal's Desk", url: `${BASE}?q=basicpage/principal-desk`, keywords: ["principal", "director", "chairman"] },
  deans: { title: "Senior Administrative Team", url: `${BASE}?q=basicpage/council-deans`, keywords: ["dean", "hod", "head of", "administration"] },
  research: { title: "Research & Development", url: `${BASE}?q=Research_and_Development_Center`, keywords: ["research", "r&d", "patent", "publication"] },
  services: { title: "Student Services", url: `${BASE}?q=pages/student-services`, keywords: ["hostel", "transport", "bus", "library", "canteen", "sports", "club"] },
  higher: { title: "Higher Education", url: `${BASE}?q=higher-studies`, keywords: ["higher studies", "ms ", "abroad", "gre"] },
  building: { title: "Land and Building Details", url: `${BASE}?q=pages/building-area`, keywords: ["block", "building", "floor", "classroom", "class room", "infrastructure", "lab ", "laboratory", "workshop", "rooms", "sq ft", "sqft"] },
  facilities: { title: "Campus Facilities", url: `${BASE}?q=pages/campus-facilities`, keywords: ["campus", "facility", "facilities", "wifi", "auditorium", "canteen", "atm", "amenities", "sports", "stadium"] },
  tour: { title: "Virtual Campus Tour", url: `${BASE}?q=pages/virtual-tour`, keywords: ["virtual tour", "360", "tour", "block", "building", "bhardwaja", "bharadwaja", "abdul kalam"] },
} satisfies Record<string, Source & { keywords: string[] }>;
export const PAGES: Record<keyof typeof PAGE_LIST, Source & { keywords: string[] }> = PAGE_LIST;

export const KNOWLEDGE_BASE = `
[VERIFIED IARE KNOWLEDGE BASE]
- Institute of Aeronautical Engineering (IARE), Dundigal, Hyderabad, Telangana 500043. Autonomous, AICTE approved, affiliated to JNTUH.
- Admissions: TS EAMCET, ECET, GATE/PGECET counselling, or management (B-category) quota.
- CSE (AI & ML): 40 faculty members; HOD Dr. M. Nagaraju.
- Fees: Rs. 1,01,000 per year for students admitted in 2026-27 (all years). Rs. 60,000 for 1st and 2nd year for 2023-24 admits. Full B.Tech tuition approx Rs. 4.18 lakh. Pay before June 10 each year; late fee Rs. 100 per day.
- Placements: recruiters include Microsoft, Amazon, TCS, Infosys, Wipro, Cognizant, Capgemini, EPAM, JPMorgan Chase. Median package around Rs. 4.5–5.0 LPA, top offers 51+ LPA.
- Exams: schedules, mid-term timetables and hall tickets are published on the IARE student portal and LMS.
- Hostels: separate boys and girls hostels with 24/7 security, Wi-Fi and mess.
- Campus: 25 acres at Dundigal; a separate, self-contained block for each department; fully Wi-Fi enabled.
- Blocks: Block 1 (5 floors, 104,679 sq ft), Block 2 (5 floors, 68,620), Block 3 (5 floors, 104,679), Block 4 (1 floor, 46,500), Block 5 (1 floor, 10,764), Block 6 (4 floors, 50,117) and the Aerospace Hub (5,478) — total built-up area 3,90,837 sq ft. Named blocks include Bhardwaja Block and Abdul Kalam Block.
- Facilities: air-conditioned auditorium (800 seats), air-conditioned library with 55,475 books, 1,564 computer terminals, 94 laboratories, 72 classrooms, 17 tutorial rooms, 3 workshops, start-up & incubation centre, 7 conference halls and 5 seminar halls, indoor stadium, canteen, HDFC bank ATM, mineral water plant, and transport fleet of 32 buses / 2 vans / 7 cars.
- Events: technical/cultural fests and hackathons held regularly.
`;

const cache = new Map<string, { at: number; value: string }>();
const TTL = 15 * 60 * 1000;

export async function fetchHtml(url: string): Promise<string> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const html = await r.text();
    cache.set(url, { at: Date.now(), value: html });
    return html;
  } finally {
    clearTimeout(t);
  }
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

export function htmlToText(html: string, max = 6000): string {
  const { document } = parseHTML(html);
  const content = document.querySelector("#block-system-main") ?? document.querySelector("main") ?? document.body;
  for (const noise of content.querySelectorAll("script, style, noscript, svg, head, nav, footer, header, .pager, .breadcrumb")) noise.remove();
  const body = content.innerHTML
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(td|th)>/gi, " | ")
    .replace(/<\/(p|div|li|tr|h[1-6]|section)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const lines = decode(body)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0 && !/copyright|all rights reserved/i.test(l));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const l of lines) if (!seen.has(l)) (seen.add(l), out.push(l));
  return out.join("\n").slice(0, max);
}

export function pickPages(question: string): Source[] {
  const q = ` ${question.toLowerCase()} `;
  const infrastructure = /\b(blocks?|buildings?|infrastructure|class\s?rooms?|floors?)\b/.test(q);
  const hits = Object.entries(PAGES)
    .map(([key, page]) => {
      const matches = page.keywords.filter((word) => q.includes(word));
      const priority = infrastructure ? ({ building: 100, tour: 90, facilities: 80 } as Record<string, number>)[key] ?? 0 : 0;
      return { page, score: matches.reduce((sum, word) => sum + word.trim().length, 0) + priority };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ page }) => page);
  const list = hits.length ? hits.slice(0, 3) : [PAGES.home];
  if (hits.length && hits.length < 3 && /contact|phone|hod|head/.test(q) && !list.some((p) => p.url === PAGES.phone.url)) list.push(PAGES.phone);
  return list.map(({ title, url }) => ({ title, url }));
}

export async function crawl(sources: Source[]) {
  return Promise.all(
    sources.map(async (s) => {
      const start = Date.now();
      try {
        const text = htmlToText(await fetchHtml(s.url));
        return { ...s, ok: true, chars: text.length, ms: Date.now() - start, text };
      } catch (e) {
        return { ...s, ok: false, chars: 0, ms: Date.now() - start, text: "", error: String(e) };
      }
    }),
  );
}

export type Update = { title: string; url: string; kind: "pdf" | "page" | "link"; category: string };

function categorize(t: string): string {
  const s = t.toLowerCase();
  if (/admission|application|seat|eamcet|cat-b/.test(s)) return "Admissions";
  if (/exam|result|hall ticket|timetable|regulation|syllabus/.test(s)) return "Examinations";
  if (/placement|recruit|career|internship/.test(s)) return "Placements";
  if (/calendar|holiday/.test(s)) return "Academics";
  if (/event|fest|symposium|hackathon|workshop|conference|seminar/.test(s)) return "Events";
  if (/court|notification|circular|notice/.test(s)) return "Notices";
  return "General";
}

const NAV_NOISE = /^(home|skip to main content|online services|read more|more|click here)$/i;

export async function getUpdates(): Promise<Update[]> {
  const html = await fetchHtml(BASE);
  const re = /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const out: Update[] = [];
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const href = (m[1] ?? "").trim();
    const title = decode((m[2] ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (title.length < 10 || title.length > 160 || NAV_NOISE.test(title)) continue;
    if (href.startsWith("#") || href.startsWith("javascript") || href.startsWith("mailto")) continue;
    let url: string;
    try {
      url = new URL(href, BASE).toString();
    } catch {
      continue;
    }
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    const isPdf = /\.pdf($|\?)/i.test(url);
    const category = categorize(title);
    // Keep documents and anything that reads like an announcement; skip menu links.
    if (!isPdf && category === "General" && !/20\d\d/.test(title)) continue;
    seen.add(key);
    out.push({ title, url, kind: isPdf ? "pdf" : url.includes("iare.ac.in") ? "page" : "link", category });
  }
  return out.slice(0, 60);
}
