import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

// Runs on the server before the sign-in page renders, so a signed-in user never sees the login form.
export default async function SignInLayout({ children }: { children: React.ReactNode }) {
  const { data } = await auth.getSession();
  if (data?.user) redirect("/chat");
  return children;
}
