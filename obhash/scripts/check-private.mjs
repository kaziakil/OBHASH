// Checks lib/ai/private-text.ts: what it must take out, and what it must leave alone. Run: npm run check:private
import { withoutPrivate } from "../lib/ai/private-text.ts";

const cases = [
  // [text, what must come out]
  ["Mail me at rahim.khan+cv@example.com please", "Mail me at [email] please"],
  ["Call 01711-234567 or +880 1711 234567", "Call [number] or [number]"],
  ["ফোন ০১৭১১২৩৪৫৬৭", "ফোন [number]"],
  ["US: (202) 555-0147", "US: [number]"],
  ["My NID is 1990123456789", "My NID is [number]"],
  ["passport number is AB1234567", "passport number is [number]"],
  ["See https://rahim.dev/cv and www.rahim.com", "See [link] and [link]"],
  ["linkedin.com/in/rahim, github.com/rahim", "[link] [link]"],
  ["my site is rahimkhan.com", "my site is [link]"],
  ["Religion: Islam\nSkills: SQL, Excel", "Religion: [private]\nSkills: SQL, Excel"],
  ["Date of Birth : 12 March 2001\nPython", "Date of Birth : [private]\nPython"],
  ["Blood group - O+\nExcel", "Blood group - [private]\nExcel"],
  ["Father's name: Karim Khan | SQL", "Father's name: [private]| SQL"],
  ["Religion: Islam Marital status: Single Skills: SQL", "Religion: [private] Marital status: [private] Skills: SQL"],
  ["Permanent address: 12 Lake Road, Dhaka\nNurse", "Permanent address: [private]\nNurse"],
  ["Religion\n\nIslam\n\nSkills\n\nSQL", "Religion\n\n[private]\n\nSkills\n\nSQL"],
  ["Religion\n\n:\n\nIslam\n\nBlood group\n\n:\n\nO+\n\nSQL", "Religion\n\n:\n\n[private]\n\nBlood group\n\n:\n\n[private]\n\nSQL"],
  ["Date of Birth:\n12 March 2001\nPython", "Date of Birth:\n[private]\nPython"],
  ["Height: 180 cm Weight: 70 kg Skills: SQL", "Height: [private] Weight: [private] Skills: SQL"],
  ["Religion: Islam Gender: Male", "Religion: [private] Gender: [private]"],
  ["Mother: Fatima, Address: 12 Lake Road", "Mother: [private] Address: [private]"],
  ["ধর্ম: ইসলাম\nদক্ষতা: এক্সেল", "ধর্ম: [private]\nদক্ষতা: এক্সেল"],
];
const keep = [
  "B.Sc 2016 - 2020 2020 - 2022 M.Sc", "Analyst 01/2019 - 05/2022", "GPA 3.75 2018 - 2022", "২০১৮ - ২০২২ ২০২২ - ২০২৪", "React.js/Next.js, Node.js, ASP.NET, ASP.NET/C#", "B.Sc/M.Sc", "monday.com and draw.io",
  "Should I use linkedin.com or bdjobs.com?", "I have 5 years of experience and 12 projects", "What should I do next?", "I want to be a health worker", "IP addresses and DNS", "I teach religion at a school",
  "Sales: 1,200,000 in 2023", "Weightlifting coach", "My score was 45%, is that OK?", "আমি নার্স হতে চাই", "Race conditions in code", "Things I address: conflicts and delays", "IP address: subnetting", "Worked on race: data pipelines", "I improved weight - loss programme sales", "Gender equality: led a workshop",
  "Nationality\nSkills\nSQL", "Vue.js/Nuxt.js", "Python 3.11, Java 17", "Dhaka University (2015-2019), 01/01/2020-31/12/2022", "Text-to-speech",
];

const wrong = [...cases, ...keep.map((t) => [t, t])].flatMap(([text, want]) => {
  const got = withoutPrivate(text);
  // The browser and the server both clean a CV, so a second time must change nothing.
  if (withoutPrivate(got) !== got) return [`${JSON.stringify(text)}\n  changes again: ${JSON.stringify(withoutPrivate(got))}`];
  return got === want.normalize("NFC") ? [] : [`${JSON.stringify(text)}\n  expected ${JSON.stringify(want)}\n  got      ${JSON.stringify(got)}`];
});
// Text built to be slow must not hold up the server.
const slow = ["1 ".repeat(10_000), "a.".repeat(10_000), "a@".repeat(10_000), "address: ".repeat(2_200), "passport ".repeat(2_200), "religion\n".repeat(2_200), "religion: ".repeat(2_000), "height: a ".repeat(2_000), "religion\n\n:\n\n".repeat(1_500), "\n".repeat(20_000), "x".repeat(20_000), "a-".repeat(10_000)].flatMap((t) => {
  const from = performance.now();
  withoutPrivate(t);
  const ms = performance.now() - from;
  return ms > 500 ? [`${Math.round(ms)} ms for ${JSON.stringify(t.slice(0, 12))} repeated`] : [];
});
const all = [...wrong, ...slow];
console.log(all.length ? all.join("\n") : `All ${cases.length + keep.length} texts handled as expected, and long text is fast.`);
process.exitCode = all.length ? 1 : 0;
