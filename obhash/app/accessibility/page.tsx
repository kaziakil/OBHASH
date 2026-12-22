import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";
import { filmTranscript } from "./film-transcript";

export const metadata: Metadata = pageMeta("Accessibility", "How accessible OBHASH SkillBridge is today, what we have not tested, and an audio-described version of our film with a transcript.", "/accessibility");

// Keep this page honest: no "compliant" or "certified", and update the limits when something is fixed or tested.
export default function Accessibility() {
  return (
    <SimplePage eyebrow="Accessibility" title="Accessibility at OBHASH" intro="What we aim for, what we have checked, and what we know is missing." updated="22 December 2026">
      <h2>What we aim for</h2>
      <p>OBHASH SkillBridge is designed for WCAG 2.1 level AA, a public standard for accessible websites. That is our target, not a certificate. A team from outside OBHASH has also reviewed the site.</p>
      <h2>What we have checked</h2>
      <p>These checks were done by December 2026. The first four used Chrome:</p>
      <ul>
        <li>An automated scan of our public and signed-in pages.</li>
        <li>Moving through the signed-in pages with the Tab key.</li>
        <li>Reading the signed-in pages on a screen 320 pixels wide, which is like zooming in to 400% on a laptop.</li>
        <li>Text contrast and wider text spacing.</li>
        <li>Looking through the site by hand in Safari and Firefox.</li>
        <li>Using sign-in, onboarding, the test and the assistant with the NVDA and VoiceOver screen readers.</li>
      </ul>
      <h2>What can help you</h2>
      <ul>
        <li>In a timed test, you can add 5 minutes when 5 minutes are left, as often as you need.</li>
        <li>You can pause the moving parts of the home page with the &ldquo;Pause motion&rdquo; button in its footer. If your device is set to reduce motion, most of them do not move at all.</li>
        <li>Our film has captions, and there is a <a href="#film">described version with a transcript</a> on this page.</li>
      </ul>
      <h2>Known limits</h2>
      <ul>
        <li>We have not tested with the JAWS screen reader or with voice control. Our detailed checks have not been repeated in Safari or Firefox.</li>
        <li>Lessons link to videos and articles on other websites. We checked the captions and audio description of the lesson videos, but not the rest of those websites.</li>
      </ul>
      <h2>Reporting a problem</h2>
      <p>If something on this site is hard or impossible for you to use, tell us on the <Link href="/contact">contact page</Link> and choose &ldquo;Report a problem&rdquo;. Say which page it was and what went wrong. You do not need an account.</p>
      <h2 id="film">Our film, with audio description</h2>
      <p>This version stops at each scene while a computer-generated voice describes what is on screen. It is longer than the film on the home page. The captions include the descriptions.</p>
      <video className="prose-film" controls playsInline preload="metadata" poster="/promo/obhash-promo-poster.jpg" width={1280} height={720} aria-label="OBHASH product film with audio description">
        <source src="/promo/obhash-promo-described.mp4" type="video/mp4" />
        <track kind="captions" src="/promo/obhash-promo-described.en.vtt" srcLang="en" label="English" />
        Your browser cannot play this video. The full transcript is below.
      </video>
      <h3>Transcript</h3>
      {filmTranscript.map(([who, text]) => <p key={text}><strong>{who}:</strong> {text}</p>)}
    </SimplePage>
  );
}
