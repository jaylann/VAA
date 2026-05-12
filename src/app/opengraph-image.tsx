import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "VAA Honesty Layer — Wir zeigen, wie sie gestimmt haben.";

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#F2EDE2",
          color: "#14110E",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          fontFamily: "ui-serif, Georgia, serif",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            fontFamily: "ui-monospace, monospace",
            color: "#4A453E",
          }}
        >
          <span>VAA · 21. Wahlperiode</span>
          <span>Editorial Nr. 01</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              fontSize: 88,
              lineHeight: 0.95,
              fontWeight: 500,
              letterSpacing: "-0.02em",
            }}
          >
            Wir zeigen,
          </div>
          <div
            style={{
              fontSize: 88,
              lineHeight: 0.95,
              fontWeight: 500,
              fontStyle: "italic",
              letterSpacing: "-0.02em",
              color: "#C8200F",
            }}
          >
            wie sie gestimmt haben.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            fontSize: 18,
            fontFamily: "ui-monospace, monospace",
            color: "#4A453E",
          }}
        >
          <span style={{ letterSpacing: 4, textTransform: "uppercase" }}>
            08 Thesen · 05 Fraktionen · Echte Abstimmungen
          </span>
          <span style={{ letterSpacing: 4, textTransform: "uppercase" }}>
            CC0
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
