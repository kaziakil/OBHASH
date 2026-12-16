import { PageFade } from "@/components/app/motion";

export default function DocsTemplate({ children }: { children: React.ReactNode }) {
  return <PageFade>{children}</PageFade>;
}
