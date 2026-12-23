import type { Metadata } from "next";
import View from "./view";

export const metadata: Metadata = { title: "Voice mock interview" };

// The learner shell shows a loading state until the browser-saved sign-in is read,
// so this page is not part of the instant-navigation shell.
export const instant = false;

export default function Page() {
  return <View />;
}
