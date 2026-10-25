import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const askSchema = z.object({
  question: z.string().min(1).max(1000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(12)
    .default([]),
});

export const askIare = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => askSchema.parse(d))
  .handler(async ({ data }) => {
    const { pickPages, crawl, KNOWLEDGE_BASE } = await import("./iare.server");
    const { streamText } = await import("ai");
    const { createOpenAI } = await import("@ai-sdk/openai");

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { answer: "The AI service is not configured yet.", sources: [], error: true };

    const pages = await crawl(pickPages(data.question));
    const context = pages
      .filter((p) => p.ok)
      .map((p) => `=== ${p.title} (${p.url}) ===\n${p.text}`)
      .join("\n\n");

    const openai = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });

    try {
      const result = streamText({
        // Cast: ai and @ai-sdk/openai bundle slightly different provider type versions.
        model: openai.responses("openai/gpt-6-astra") as never,
        system: `You are the official AI campus assistant for the Institute of Aeronautical Engineering (IARE), Hyderabad.
Answer using the verified knowledge base and the live pages fetched from iare.ac.in below. Prefer verified facts for fees, HOD names, faculty counts, location and placements. If the information is not present, say so honestly and point to the most relevant iare.ac.in page. Be concise and professional; use short bullet points and bold key figures. Do not invent numbers.

${KNOWLEDGE_BASE}

[LIVE CONTENT FROM iare.ac.in]
${context || "(live site unreachable right now)"}`,
        messages: [...data.history, { role: "user" as const, content: data.question }],
        providerOptions: {
          openai: {
            forceReasoning: true,
            reasoningEffort: "low",
            reasoningSummary: "auto",
            store: false,
            include: ["reasoning.encrypted_content"],
          },
        },
      });
      const answer = await result.text;
      return {
        answer: answer || "I couldn't produce an answer for that. Please try rephrasing.",
        sources: pages.map(({ title, url, ok }) => ({ title, url, ok })),
        error: false,
      };
    } catch (e: unknown) {
      const status = (e as { statusCode?: number })?.statusCode;
      const msg =
        status === 402
          ? "AI credits are used up for this workspace. Please add credits to continue."
          : status === 429
            ? "Too many requests right now. Please wait a moment and try again."
            : "The assistant couldn't respond right now. Please try again.";
      console.error("askIare failed", e);
      return { answer: msg, sources: [], error: true };
    }
  });

export const getLiveUpdates = createServerFn({ method: "GET" }).handler(async () => {
  const { getUpdates } = await import("./iare.server");
  try {
    return { updates: await getUpdates(), fetchedAt: new Date().toISOString(), ok: true };
  } catch (e) {
    console.error("getLiveUpdates failed", e);
    return { updates: [], fetchedAt: new Date().toISOString(), ok: false };
  }
});

export const runCrawl = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ query: z.string().min(1).max(300) }).parse(d))
  .handler(async ({ data }) => {
    const { pickPages, crawl } = await import("./iare.server");
    const pages = await crawl(pickPages(data.query));
    return pages.map((p) => ({ ...p, text: p.text.slice(0, 1500) }));
  });
