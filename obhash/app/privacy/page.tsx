import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata: Metadata = pageMeta("Privacy", "What OBHASH SkillBridge collects, why, who can see your results, and how to delete your data.", "/privacy");

export default function Privacy() {
  return (
    <SimplePage eyebrow="Privacy" title="Your data stays yours" intro="What we collect, why we need it, and who can see it. Written in plain words." updated="17 December 2026">
      <h2>What we collect</h2>
      <ul>
        <li>The CV you upload, and the skills we find in it.</li>
        <li>Your test answers, scores and learning progress.</li>
        <li>Integrity signals during tests that count: tab switches, paste events and, only if you turn it on, webcam checks.</li>
        <li>Your name and email, so you can sign in.</li>
        <li>Your profile: education, current status, weekly study time, target role, and the work history, education and skills read from your CV.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>Only to build your gap report, your learning path and your readiness score. We do not sell your data, and we do not use your CV to train AI models.</p>
      <h2>Where we keep it</h2>
      <p>Your profile and skills are saved to your account in our database, and your CV file is kept in private storage, so both are there when you sign in on another device. Test answers, scores and learning progress are kept in your browser for now.</p>
      <h2>Who can see your results</h2>
      <p>No one, until you choose. A result becomes visible when you share its link, or when you opt in to show it to employers. You can switch sharing off at any time.</p>
      <h2>Keeping and deleting</h2>
      <p>You can delete your profile, CV and learning data yourself in <Link href="/settings">Settings</Link>. You can ask us to delete your account at any time through the <Link href="/contact">contact page</Link>. Your CV, answers and scores are then removed, and shared links stop working.</p>
      <h2>Questions</h2>
      <p>Write to us on the <Link href="/contact">contact page</Link>.</p>
    </SimplePage>
  );
}
