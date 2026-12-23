import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { jobsOpen } from "@/lib/jobs/open";
import View from "./view";

export const metadata: Metadata = { title: jobsOpen ? "Job matches" : "Page not found" };

// The learner shell shows a loading state until the browser-saved sign-in is read,
// so this page is not part of the instant-navigation shell.
export const instant = false;

export default function Page() {
  if (!jobsOpen) notFound(); // no job source has agreed yet
  return <View />;
}
