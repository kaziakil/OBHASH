import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata: Metadata = pageMeta("Terms", "The terms for using OBHASH SkillBridge, its AI-free assessments and verified results.", "/terms");

export default function Terms() {
  return (
    <SimplePage eyebrow="Terms" title="Terms of use" intro="The rules for using OBHASH, kept short." updated="13 December 2026">
      <h2>Using the service</h2>
      <p>OBHASH helps you find skill gaps, learn, and prove your progress. Learning is free. Some features, such as a verified re-assessment or Plus, are paid. See the <Link href="/pricing">pricing page</Link>.</p>
      <h2>Fair tests</h2>
      <p>Tests that count toward your score must be your own work, without AI or outside help. The coach is locked during these tests and integrity checks run. A result that breaks these rules can be withdrawn.</p>
      <h2>Your content</h2>
      <p>You own your CV and your answers. You give us permission to process them only to run the service for you. See the <Link href="/privacy">privacy page</Link> for details.</p>
      <h2>Payments and refunds</h2>
      <p>Access unlocks once a payment is verified. Plus can be cancelled at any time and runs until the end of the paid period. If a paid test fails because of a fault on our side, you can take it again at no cost.</p>
      <h2>Scores are evidence, not a guarantee</h2>
      <p>A readiness score shows what you showed in a test. It does not promise a job offer.</p>
      <h2>Demo build</h2>
      <p>This site is a demo. It uses sample data throughout and does not take real payments.</p>
      <h2>Contact</h2>
      <p>Questions about these terms go to the <Link href="/contact">contact page</Link>.</p>
    </SimplePage>
  );
}
