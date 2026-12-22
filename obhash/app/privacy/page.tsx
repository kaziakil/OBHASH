import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata: Metadata = pageMeta("Privacy", "What OBHASH SkillBridge collects, why, who can see your results, and how to delete your data.", "/privacy");

export default function Privacy() {
  return (
    <SimplePage eyebrow="Privacy" title="Your data stays yours" intro="What we collect, why we need it, and who can see it. Written in plain words." updated="22 December 2026">
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email and profile photo from Google, so you can sign in.</li>
        <li>Your profile: education, current status, weekly study time and target role.</li>
        <li>What we read from your CV: work history, education, location, certifications, languages and skills. If you upload a file, we keep the file too.</li>
        <li>Your test answers, scores and test times.</li>
        <li>Integrity signals during tests that count: how many times you switched tabs or pasted.</li>
        <li>Your learning progress, portfolio samples and settings.</li>
        <li>Your name, email and message, if you use the contact form.</li>
        <li>Page visit statistics, collected with Vercel Web Analytics.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>To build your gap report, your learning path and your readiness score, to answer you in the assistant, and to keep the site working. We do not sell your data, and we do not use your CV to train AI models.</p>
      <h2>Where we keep it</h2>
      <p>Your profile, the details from your CV, your skills, and your test answers, scores and integrity signals are saved to your account in our database. An uploaded CV file is kept in private storage. They are there when you sign in on another device.</p>
      <p>Learning progress, portfolio samples and settings are kept only in the browser you use. Mock interview recordings stay in your browser and are not uploaded to us.</p>
      <h2>Services that handle your data</h2>
      <ul>
        <li><strong>Neon</strong> runs our database and sign-in. <strong>Google</strong> confirms who you are when you sign in.</li>
        <li><strong>Vercel</strong> hosts the site, stores CV files, checks for bots when you use the contact form, and passes AI requests to the companies that run the AI models.</li>
        <li><strong>AI model providers</strong> receive the text of your CV when you ask us to read it. We remove email addresses, phone numbers and links from that text first. When you use the assistant, they receive your messages, your name, and a summary of your profile, skills and scores.</li>
        <li><strong>Your browser&rsquo;s speech service</strong> turns your voice into text if you speak your interview answers. Some browsers send the audio to their maker to do this.</li>
      </ul>
      <h2>Who can see your results</h2>
      <p>Other learners and employers cannot see your results. Public result pages and employer visibility are not live yet: the switches in Settings only save your choice, and the public result page shows sample data.</p>
      <h2>Keeping and deleting</h2>
      <p>We keep your data until you delete it. In <Link href="/settings">Settings</Link> you can download the data held in your browser, or delete your profile, CV, skills, test answers and scores from your account and your browser.</p>
      <p>This does not remove your sign-in account (your name, email and photo), or messages you sent us from the contact page. You cannot delete those in the app yet. Ask us on the <Link href="/contact">contact page</Link>.</p>
      <h2>Questions</h2>
      <p>Send us your question on the <Link href="/contact">contact page</Link>. Your message is saved in our database for our team to read, and we use it only to answer you.</p>
    </SimplePage>
  );
}
