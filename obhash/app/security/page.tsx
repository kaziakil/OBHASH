import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";

export const metadata: Metadata = pageMeta("Security", "How to report a security problem in OBHASH SkillBridge, what to include, what not to do, and when we answer.", "/security");

// Keep this page honest: no "certified" or "audited", and check the protections against the code when they change.
export default function Security() {
  return (
    <SimplePage eyebrow="Security" title="Report a security problem" intro="Found a way to break into OBHASH, or to see data you should not see? Please tell us. We want to fix it." updated="23 December 2026">
      <h2>How to report</h2>
      <p>Use our <Link href="/contact?topic=security">contact form</Link> and choose &ldquo;Report a security problem&rdquo;. You do not need an account. Please write in English.</p>
      <p>Please do not post the problem in public before we have had time to fix it.</p>
      <h2>What to include</h2>
      <ul>
        <li>The page or address where you found it.</li>
        <li>The steps to see it again, one by one.</li>
        <li>What someone could do with it.</li>
        <li>The date and time you tested, and the browser or tool you used.</li>
      </ul>
      <p>The form takes text only, up to 4,000 characters. Do not put passwords or other people&rsquo;s data in it. If you have files to show us, say so and we will reply by email.</p>
      <h2>What is in scope</h2>
      <p>This website and its own server addresses, including sign-in, profiles, CV files, tests, results and the assistant.</p>
      <p>Services run by other companies, such as Google, Neon and Vercel, are not in scope. Please report problems in their products to them. If the way we use a service causes the problem, tell us.</p>
      <h2>What not to do</h2>
      <ul>
        <li>Do not open, change, copy or delete other people&rsquo;s data. Test only with your own account. If you see someone else&rsquo;s data by accident, stop, do not keep it, and tell us.</li>
        <li>Do not overload the site or try to take it down.</li>
        <li>Do not send spam, including through our forms.</li>
        <li>Do not trick, pressure or threaten people, such as our team or our learners.</li>
      </ul>
      <h2>When we answer</h2>
      <p>We aim to reply within 3 working days. We are a small team, so this is an aim, not a guarantee. We will tell you if we can confirm the problem, and we will write again when it is fixed.</p>
      <h2>If you act in good faith</h2>
      <p>If you honestly try to follow this page, we will not take legal action against you for finding and reporting a problem. If you break a rule by accident, stop and tell us. We cannot promise this for other companies or for the authorities.</p>
      <h2>Rewards</h2>
      <p>We do not pay for reports and have no bug bounty.</p>
      <h2>How we protect OBHASH today</h2>
      <ul>
        <li>You sign in with Google. We never see or store your Google password.</li>
        <li>Our server takes your identity from your sign-in session before it opens your saved profile, tests or CV file.</li>
        <li>CV files that you ask us to keep are in private storage. Only the account that owns a file can download it through the site.</li>
        <li>Our pages tell the browser not to load scripts from other websites, and not to let other websites show our pages inside theirs.</li>
        <li>We limit how often people can send contact messages, upload CV files and use the AI features.</li>
      </ul>
      <p>We check this ourselves. No outside company has tested our security, and no system is perfectly safe. To see what data we hold and who handles it, read our <Link href="/privacy">privacy page</Link>.</p>
    </SimplePage>
  );
}
