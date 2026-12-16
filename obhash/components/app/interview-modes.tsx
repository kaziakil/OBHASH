import Link from "next/link";
import { cn } from "@/lib/utils";

const modes = [
  { id: "text", href: "/interview", label: "Text" },
  { id: "voice", href: "/voice-interview", label: "Voice" },
  { id: "video", href: "/video-interview", label: "Video" },
] as const;

/** Switch between the text, voice and video mock interviews. */
export function InterviewModes({ active }: { active: (typeof modes)[number]["id"] }) {
  return (
    <nav aria-label="Interview mode" className="inline-flex border">
      {modes.map((m) => (
        <Link key={m.id} href={m.href} aria-current={m.id === active ? "page" : undefined}
          className={cn("px-3 py-1.5 text-sm", m.id === active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
          {m.label}
        </Link>
      ))}
    </nav>
  );
}
