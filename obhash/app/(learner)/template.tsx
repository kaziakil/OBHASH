import { PageRise } from "@/components/app/motion";

// A template remounts on every navigation, so each learner page rises in while the sidebar stays put.
export default function LearnerTemplate({ children }: { children: React.ReactNode }) {
  return <PageRise>{children}</PageRise>;
}
