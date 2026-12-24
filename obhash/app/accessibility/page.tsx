import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";
import { SHARING_OPEN } from "@/lib/uplift/shared";
import { filmTranscript } from "./film-transcript";

export const metadata: Metadata = pageMeta("Accessibility", "How accessible OBHASH SkillBridge is today, what we have not tested, and an audio-described version of our film with a transcript.", "/accessibility");

// Keep this page honest: no "compliant" or "certified", and update the limits when something is fixed or tested.
export default function Accessibility() {
  return (
    <SimplePage eyebrow="Accessibility" title="Accessibility at OBHASH" intro="What we aim for, what we have checked, and what we know is missing." updated="24 December 2026">
      <h2>What we aim for</h2>
      <p>OBHASH SkillBridge is designed for WCAG 2.2 level AA, a public standard for accessible websites. That is our target, not a certificate. A team from outside OBHASH reviewed the site while our target was still version 2.1. We checked what version 2.2 adds ourselves.</p>
      <h2>What we have checked</h2>
      <p>These checks were done by December 2026. The first five used Chrome:</p>
      <ul>
        <li>An automated scan of our public and signed-in pages.</li>
        <li>Moving through the signed-in pages with the Tab key.</li>
        <li>Reading the signed-in pages on a screen 320 pixels wide, which is like zooming in to 400% on a laptop.</li>
        <li>Text contrast and wider text spacing.</li>
        <li>The six checks that WCAG 2.2 adds at levels A and AA, at computer and phone widths. For example, nothing hides the item you have focused, and buttons are big enough or have space around them.</li>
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
        <li>We have not tested with the JAWS screen reader or with voice control. We tested phone widths in Chrome on a computer, and have not repeated the WCAG 2.2 checks on a real phone or with a screen reader. Our detailed checks have not been repeated in Safari or Firefox.</li>
        <li>Lessons link to videos and articles on other websites. We checked the captions and audio description of the lesson videos, but not the rest of those websites.</li>
      </ul>
      <p>Our <Link href="/accessibility/report">accessibility report</Link> goes through each WCAG 2.2 check at levels A and AA, and says where we fall short. We wrote it ourselves.</p>
      <h2>Reporting a problem</h2>
      <p>If something on this site is hard or impossible for you to use, tell us on the <Link href="/contact">contact page</Link> and choose &ldquo;Report a problem&rdquo;. Say which page it was and what went wrong. You do not need an account.</p>
      <h2 id="film">Our film, with audio description</h2>
      <p>This version stops at each scene while a computer-generated voice describes what is on screen. It is longer than the film on the home page. The captions include the descriptions.</p>
      <video className="prose-film" controls playsInline preload="metadata" poster="/promo/obhash-promo-poster.jpg" width={1280} height={720} aria-label="OBHASH product film with audio description">
        <source src="/promo/obhash-promo-described.mp4" type="video/mp4" />
        <track kind="captions" src="/promo/obhash-promo-described.en.vtt" srcLang="en" label="English" />
        Your browser cannot play this video. The full transcript is below.
      </video>
      {!SHARING_OPEN && <p style={{ marginTop: 14 }}><strong>Please note:</strong> The film shows a public result page that &ldquo;anyone can check&rdquo;. Sharing a result with others is not open yet. The people and scores are examples. OBHASH also cannot see who took a test, or whether they used other tools.</p>}
      <h3>Transcript</h3>
      {filmTranscript.map(([who, text]) => <p key={text}><strong>{who}:</strong> {text}</p>)}
    </SimplePage>
  );
}
