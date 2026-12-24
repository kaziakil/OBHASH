import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { ResultPage, VerifyView } from "@/components/verify/verify-view";
import { perMinute } from "@/lib/request";
import { readPublicResult } from "@/lib/uplift/public";

const limited = perMinute(60);

// Read from the database on every load and never cached, so a stopped link stops at once.
// React's cache() only shares the answer between the title and the page of one load.
const lookup = cache(async (id: string) => {
  await connection();
  const h = await headers();
  if (limited(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown")) return "limited";
  try {
    return await readPublicResult(id);
  } catch (e) {
    console.error("[verify]", (e as Error).name, (e as { code?: string }).code ?? "");
    return "failed";
  }
});

export async function generateMetadata({ params }: PageProps<"/verify/[id]">): Promise<Metadata> {
  const result = await lookup((await params).id);
  return {
    title: result === "limited" ? "Too many requests" : result === "failed" ? "Result not loaded" : result ? "OBHASH result" : "Result not found",
    description: "Test scores that a learner chose to share.",
    robots: { index: false, follow: false }, referrer: "no-referrer",
  };
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border bg-card p-6">
      <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

async function Result({ params }: { params: PageProps<"/verify/[id]">["params"] }) {
  const result = await lookup((await params).id);
  if (result === "limited") return <Message title="Too many requests">Wait a minute, then reload this page.</Message>;
  if (result === "failed") return <Message title="We couldn't load this result">Reload this page to try again.</Message>;
  if (!result) return <Message title="Result not found">There is no result at this link. It may be wrong, or it is not shared. Ask the person who sent it to you for a new link.</Message>;
  return <VerifyView result={result} />;
}

export default function VerifyPage({ params }: PageProps<"/verify/[id]">) {
  return (
    <ResultPage>
      <Suspense fallback={<div role="status"><p className="text-sm text-muted-foreground">Loading the result…</p></div>}>
        <Result params={params} />
      </Suspense>
    </ResultPage>
  );
}
