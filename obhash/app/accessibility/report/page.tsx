import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";
import { levelA, levelAA, type Answer, type Criterion } from "./criteria";

export const metadata: Metadata = pageMeta("Accessibility report", "How OBHASH SkillBridge does on each WCAG 2.2 level A and AA check. Self-assessed, with what fails and what we have not tested.", "/accessibility/report");

const answers: Answer[] = ["Supports", "Partially Supports", "Does Not Support", "Not Applicable"];
const all = [...levelA, ...levelAA];

// On phones each row becomes a block (landing-v4.css). The roles keep it a table for screen readers when that happens.
function Criteria({ level, rows }: { level: string; rows: Criterion[] }) {
  return (
    <table className="report-t" role="table">
      <caption>WCAG 2.2 level {level}: {rows.length} criteria</caption>
      <thead role="rowgroup">
        <tr role="row"><th scope="col" role="columnheader">Criterion</th><th scope="col" role="columnheader">Answer</th><th scope="col" role="columnheader">Remarks</th></tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((c) => (
          <tr key={c.id} role="row">
            <th scope="row" role="rowheader">{c.id} {c.name}</th>
            <td role="cell"><strong>{c.answer}</strong></td>
            <td role="cell">{c.remarks}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Keep this page honest: self-assessed, and no "compliant", "certified" or "conformant". Update it after each big release.
export default function AccessibilityReport() {
  return (
    <SimplePage eyebrow="Accessibility" title="Accessibility report" intro="How we do on each check of WCAG 2.2 at levels A and AA, including what is not good enough yet." updated="24 December 2026">
      <h2>About this report</h2>
      <p><strong>This report is self-assessed.</strong> We tested the product and wrote the answers ourselves. Nobody outside OBHASH has checked them.</p>
      <ul>
        <li><strong>Product:</strong> OBHASH SkillBridge, version 0.1.0</li>
        <li><strong>Report date:</strong> 24 December 2026</li>
        <li><strong>Description:</strong> a website that compares your CV with a job, helps you learn the missing skills, and tests you without AI. The report covers the public pages and the signed-in pages.</li>
        <li><strong>Contact:</strong> our <Link href="/contact">contact page</Link>. You do not need an account.</li>
        <li><strong>Standard:</strong> <a href="https://www.w3.org/TR/WCAG22/">Web Content Accessibility Guidelines (WCAG) 2.2</a>, levels A and AA. We did not assess level AAA.</li>
      </ul>
      <p>The report follows the structure of the VPAT&reg; 2.5 WCAG edition. It is not the official form. VPAT is a registered mark of the Information Technology Industry Council (ITI).</p>

      <h2>How we tested</h2>
      <p>We tested between 22 and 24 December 2026, mostly in Chrome on a computer and on a local copy of the site.</p>
      <ul>
        <li>An automated scan (axe-core) with the WCAG 2.0, 2.1 and 2.2 rules for A and AA, at computer and phone widths.</li>
        <li>The keyboard: order, visible focus, hidden focus and traps.</li>
        <li>Pages at 320 pixels wide, wider text spacing, and contrast measured by hand where the scan could not judge it.</li>
        <li>Reading the code for things a scan cannot see.</li>
        <li>A look through the site by hand in Safari and Firefox. The other checks were not repeated there.</li>
        <li>NVDA and VoiceOver, on sign-in, onboarding, the test and the assistant. The team confirmed these tests on 22 December 2026, but there is no written record of them.</li>
      </ul>

      <h2>What we have not tested</h2>
      <ul>
        <li>The JAWS screen reader and voice control.</li>
        <li>Real phones. Phone widths were a narrow window on a computer.</li>
        <li>Any screen reader on the changes we made on 23 and 24 December 2026.</li>
        <li>Lesson pages on other websites, beyond the captions and audio description of their videos.</li>
        <li>Pop-ups for deleting data and closing an account, and a verified result page with a real result.</li>
      </ul>

      <h2>What the answers mean</h2>
      <ul>
        <li><strong>Supports:</strong> we found no problem that is still open, or there is another way that works as well.</li>
        <li><strong>Partially Supports:</strong> some of the product does not meet the check, or we could not prove that it does.</li>
        <li><strong>Does Not Support:</strong> most of the product does not meet the check.</li>
        <li><strong>Not Applicable:</strong> the product has nothing that this check is about.</li>
      </ul>

      <h2>Summary</h2>
      <p>WCAG 2.2 has {all.length} criteria at levels A and AA. The old criterion 4.1.1 Parsing is not listed, because WCAG 2.2 removed it.</p>
      <ul>
        {answers.map((a) => <li key={a}><strong>{a}:</strong> {all.filter((c) => c.answer === a).length}</li>)}
      </ul>

      <h2>Level A</h2>
      <Criteria level="A" rows={levelA} />

      <h2>Level AA</h2>
      <Criteria level="AA" rows={levelAA} />

      <h2>Updates</h2>
      <p>We plan to update this report after each big release. If you find something that does not match it, tell us on the <Link href="/contact">contact page</Link> and choose &ldquo;Report a problem&rdquo;. For a shorter version, read our <Link href="/accessibility">accessibility page</Link>.</p>
      <p>This report describes what we found on the date above. It is not a promise or a certificate.</p>
    </SimplePage>
  );
}
