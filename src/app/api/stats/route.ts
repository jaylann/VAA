import { query } from "../../../../db/client";
import { mdbDataset } from "@/data/mdbs";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(): Promise<Response> {
  try {
    const [mdbsRow] = await query<{ count: number }>(
      "SELECT COUNT(*)::int as count FROM mdbs",
    );
    const [speechesRow] = await query<{ count: number }>(
      "SELECT COUNT(*)::int as count FROM speeches",
    );
    const [chunksRow] = await query<{ count: number }>(
      "SELECT COUNT(*)::int as count FROM speech_chunks",
    );

    return Response.json(
      {
        mdbs: mdbsRow?.count ?? 0,
        speeches: speechesRow?.count ?? 0,
        chunks: chunksRow?.count ?? 0,
        asOf: new Date().toISOString(),
      },
      {
        headers: {
          "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch {
    return Response.json(
      {
        mdbs: Object.keys(mdbDataset.mdbs ?? {}).length,
        speeches: 0,
        chunks: 0,
        asOf: new Date().toISOString(),
        fallback: true,
      },
      {
        headers: {
          "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      },
    );
  }
}
