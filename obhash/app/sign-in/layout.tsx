import type { Metadata } from "next";
import { SignedInRedirect } from "./gate";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInLayout({ children }: { children: React.ReactNode }) {
  return <SignedInRedirect>{children}</SignedInRedirect>;
}
