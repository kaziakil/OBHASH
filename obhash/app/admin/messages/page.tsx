import type { Metadata } from "next";
import View from "./view";

export const metadata: Metadata = { title: "Messages" };

// Like the learner pages, the page waits for its data in the browser.
export const instant = false;

export default function Page() {
  return <View />;
}
