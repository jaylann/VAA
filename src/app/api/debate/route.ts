import { z } from "zod";
import { orchestrateDebate, type DebateEvent } from "@/lib/debate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  mdbIds: z.array(z.number().int()).min(2).max(4),
  topic: z.string().min(3).max(500),
  maxTurns: z.number().int().min(2).max(8).optional(),
});

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const RATE_BUCKET = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 6;
function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
function rateLimited(req: Request, route: string): boolean {
  const key = `${clientIp(req)}:${route}`;
  const now = Date.now();
  const cur = RATE_BUCKET.get(key);
  if (!cur || cur.resetAt < now) {
    RATE_BUCKET.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  cur.count += 1;
  return cur.count > RATE_MAX;
}

export async function POST(req: Request): Promise<Response> {
  if (!process.env.OPENAI_API_KEY) return jsonError(503, "OPENAI_API_KEY required");
  if (rateLimited(req, "debate")) return jsonError(429, "too many requests");

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 50_000) {
    return jsonError(413, "payload too large");
  }

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return jsonError(400, "invalid json");
  }
  if (!parsed.success) return jsonError(400, parsed.error.message);

  const { mdbIds, topic } = parsed.data;
  const maxTurns = Math.min(8, parsed.data.maxTurns ?? 6);

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
          );
        } catch {
          // ignore closed controller
        }
      };
      const emit = (e: DebateEvent) => {
        switch (e.type) {
          case "session":
            send("session", { sessionId: e.sessionId });
            break;
          case "moderator":
            send("moderator", {
              phase: e.phase,
              nextSpeakerId: e.nextSpeakerId,
              focus: e.focus,
              utterance: e.utterance,
            });
            break;
          case "turn-start":
            send("turn-start", { speakerId: e.speakerId });
            break;
          case "delta":
            send("delta", { speakerId: e.speakerId, text: e.text });
            break;
          case "turn-end":
            send("turn-end", { speakerId: e.speakerId, citations: e.citations });
            break;
          case "done":
            send("done", {});
            break;
          case "error":
            send("error", { message: e.message });
            break;
        }
      };
      try {
        await orchestrateDebate({ mdbIds, topic, maxTurns }, emit);
      } catch (err) {
        send("error", { message: (err as Error).message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
