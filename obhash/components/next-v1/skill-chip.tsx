import { Badge } from "@/components/ui/badge";

export function SkillChip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "have" | "missing" }) {
  return (
    <Badge variant={tone === "have" ? "default" : "outline"} className={tone === "missing" ? "border-dashed text-muted-foreground" : undefined}>
      {children}
    </Badge>
  );
}
