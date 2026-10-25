import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowUp, Bot, Loader2, User, Globe, Sparkles } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { UpdatesList } from "@/components/UpdatesList";
import { askIare, getLiveUpdates } from "@/lib/iare.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IARE AI Assistant — Ask anything about IARE" },
      { name: "description", content: "Ask questions about IARE admissions, fees, faculty and placements, answered from the official website." },
      { property: "og:title", content: "IARE AI Assistant" },
      { property: "og:description", content: "AI answers about IARE, grounded in the official iare.ac.in website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

type Msg = { role: "user" | "assistant"; content: string; sources?: { title: string; url: string; ok: boolean }[] };

const SUGGESTIONS = [
  "What is the fee structure for B.Tech?",
  "Who is the HOD of CSE (AI & ML)?",
  "Which companies recruit from IARE?",
  "Where is the college located?",
];

function AssistantPage() {
  const ask = useServerFn(askIare);
  const fetchUpdates = useServerFn(getLiveUpdates);
  const updates = useQuery({ queryKey: ["updates"], queryFn: () => fetchUpdates(), refetchInterval: 10 * 60 * 1000 });
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history = messages.slice(-10).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await ask({ data: { question: q, history } });
      setMessages((m) => [...m, { role: "assistant", content: res.answer, sources: res.sources }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader title="AI Assistant" subtitle="Answers grounded in live content from the official IARE website." />
      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_340px] lg:p-8">
        <section className="flex h-[calc(100vh-12rem)] min-h-[480px] flex-col overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="mx-auto max-w-xl py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[image:var(--gradient-hero)] text-primary-foreground">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-xl font-semibold">How can I help you today?</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Ask about admissions, fees, departments, faculty, exams or placements.
                </p>
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-lg border bg-background px-4 py-3 text-left text-sm transition-colors hover:border-accent hover:bg-muted"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                    m.role === "user" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
                  }`}
                >
                  {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                  }`}
                >
                  <div className="prose-chat">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-2">
                      {m.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground hover:text-primary"
                        >
                          <Globe className="h-3 w-3" /> {s.title}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Reading iare.ac.in and preparing an answer…
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t bg-background p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about IARE…"
              className="flex-1 rounded-lg border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="grid h-11 w-11 place-items-center rounded-lg bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </section>

        <aside className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)] lg:h-[calc(100vh-12rem)] lg:min-h-[480px] lg:overflow-y-auto">
          <div className="sticky top-0 flex items-center justify-between border-b bg-card px-4 py-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <span className="h-2 w-2 animate-pulse rounded-full bg-success" /> Latest from IARE
            </h3>
            <Link to="/updates" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          {updates.isLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : (
            <UpdatesList compact items={(updates.data?.updates ?? []).slice(0, 8)} />
          )}
        </aside>
      </div>
    </AppShell>
  );
}
