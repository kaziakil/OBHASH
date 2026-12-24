import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata: Metadata = pageMeta("Terms", "The terms for using OBHASH SkillBridge, its AI-free assessments and its results.", "/terms");

export default function Terms() {
  return (
    <SimplePage eyebrow="Terms" title="Terms of use" intro="The rules for using OBHASH, kept short." updated="24 December 2026">
      <h2>Using the service</h2>
      <p>OBHASH helps you find skill gaps, learn, and prove your progress. Learning is free. We plan to charge for some features, such as a re-assessment or Plus, but we take no payments today. See the <Link href="/pricing">pricing page</Link>.</p>
      <h2>Minimum age</h2>
      <p>You must be 16 or older to use OBHASH. We ask you to confirm this before you start. If you are under 16, please do not use OBHASH or add a CV.</p>
      <h2>Fair tests</h2>
      <p>Tests that count toward your score must be your own work, without AI or outside help. The assistant, the coach, mock interviews and AI summaries are locked during these tests, and we count how often you leave the test window or paste text. See <Link href="/responsible-ai">how we use AI</Link>. A result that breaks these rules can be withdrawn.</p>
      <h2>Your content</h2>
      <p>You own your CV and your answers. You give us permission to process them only to run the service for you. See the <Link href="/privacy">privacy page</Link> for details.</p>
      <h2>Closing your account or deleting your data</h2>
      <p>These are two different things, and you can do both in <Link href="/settings">Settings</Link>.</p>
      <ul>
        <li><strong>Close my account</strong> signs you out and stops us using your saved data. We still store it. Sign in again to reopen your account.</li>
        <li><strong>Delete my CV and data</strong> deletes your profile, CV, skills, test answers, scores, question reports, the roles you started tests for, uplift reports, mock interviews, lesson progress, coach use, work samples and study reminders. It also erases your saved assistant chats, which can take a day or more. We keep basic facts about AI requests, without your account ID. This cannot be undone. Your sign-in account and messages you sent us stay until you ask us to delete them on the <Link href="/contact">contact page</Link>.</li>
      </ul>
      <h2>Payments and refunds</h2>
      <p>Payments are not open yet. When they open, these rules apply. Access unlocks once a payment is verified. Plus can be cancelled at any time and runs until the end of the paid period. If a paid test fails because of a fault on our side, you can take it again at no cost.</p>
      <h2>Scores are evidence, not a guarantee</h2>
      <p>A readiness score shows what you showed in a test. It does not promise a job offer.</p>
      <h2>Demo build</h2>
      <p>This site is a demo. Some pages show sample data, and it does not take real payments. The data you add about yourself is real and is saved as the <Link href="/privacy">privacy page</Link> explains.</p>
      <h2>Contact</h2>
      <p>Questions about these terms go to the <Link href="/contact">contact page</Link>.</p>
    </SimplePage>
  );
}
