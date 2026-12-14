import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata = { title: "Page not found" };

// Any unknown address lands here, with the same header and footer as the rest of the public site.
export default function NotFound() {
  return (
    <SimplePage eyebrow="404" title="We can't find that page" intro="The link may be old or mistyped. Nothing is lost: your skills and progress are saved.">
      <p>Here are the places most people are looking for:</p>
      <ul>
        <li><Link href="/">Home</Link>: what OBHASH does</li>
        <li><Link href="/chat">Your guide</Link>: pick up where you left off</li>
        <li><Link href="/verify">Check a result</Link>: open a shared readiness report</li>
        <li><Link href="/contact">Contact us</Link>: tell us which link was broken</li>
      </ul>
    </SimplePage>
  );
}
