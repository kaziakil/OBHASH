import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/lib/auth/server";

// The session check reads cookies, so it runs inside Suspense and is streamed instead of prerendered.
export default function SignInLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RedirectIfSignedIn>{children}</RedirectIfSignedIn>
    </Suspense>
  );
}

// Runs on the server before the sign-in form renders, so a signed-in user never sees it.
async function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  // Stop prerendering here; otherwise Neon Auth touches cookies() at build time and logs a cookie error.
  await connection();
  const { data } = await auth.getSession();
  if (data?.user) redirect("/chat");
  return children;
}
