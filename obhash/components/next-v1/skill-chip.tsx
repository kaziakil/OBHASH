import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** A long skill name goes on to the next line, so it stays inside its card. */
export function SkillChip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "have" | "missing" }) {
  return (
    <Badge variant={tone === "have" ? "default" : "outline"} className={cn("h-auto min-h-5 max-w-full shrink whitespace-normal wrap-anywhere", tone === "missing" && "border-dashed text-muted-foreground")}>
      {children}
    </Badge>
  );
}
