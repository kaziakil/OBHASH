import { PageRise } from "@/components/app/motion";

export default function DocsTemplate({ children }: { children: React.ReactNode }) {
  return <PageRise>{children}</PageRise>;
}
