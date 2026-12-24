"use client";

// Last resort: the root layout or app/error.tsx itself crashed. This replaces the whole document,
// so it brings its own styles and uses none of the app's providers, components or fonts.
// The error itself is not shown or logged here: its message could hold personal data.
const button = { display: "inline-flex", alignItems: "center", height: 44, padding: "0 18px", border: 0, borderRadius: 8, font: "inherit", fontSize: 16, fontWeight: 500, textDecoration: "none", cursor: "pointer" } as const;

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <head>
        <title>Something went wrong · OBHASH</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", color: "#0a0a0a", background: "#fff" }}>
        <main
          id="main"
          style={{
            boxSizing: "border-box", minHeight: "100vh", padding: "64px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, textAlign: "center",
            background: "radial-gradient(55% 65% at 50% 0%,#dcfce7 0%,rgba(220,252,231,0) 72%)",
          }}
        >
          {/* role alert: the page changed without a page load, so it is read out. */}
          <div role="alert">
            <h1 style={{ margin: 0, fontSize: "clamp(32px,3.4vw,52px)", fontWeight: 400, lineHeight: 1.08, letterSpacing: "-.035em" }}>Something went wrong</h1>
            <p style={{ margin: "20px auto 0", maxWidth: 520, fontSize: 19, lineHeight: 1.55, color: "#525252" }}>
              OBHASH stopped working. It is a problem on our side, not something you did. Try again, or go back to home.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 8 }}>
            <button type="button" onClick={() => retry()} style={{ ...button, background: "#15803d", color: "#fff" }}>Try again</button>
            {/* A plain link on purpose: a full page load starts the app from scratch. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...button, background: "#fff", color: "#0a0a0a", boxShadow: "inset 0 0 0 1px #e5e5e5" }}>Back to home</a>
          </div>
        </main>
      </body>
    </html>
  );
}
