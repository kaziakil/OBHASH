import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const { concernIn, HIDDEN_MESSAGE, SAFE_REPLY } = await load("lib/ai/safety.ts");
const { withoutPrivate } = await load("lib/ai/private-text.ts");
const { cleanText, cvForAi, textForAi } = await load("lib/ai/clean-text.ts");

const each = (texts, want) => { for (const t of texts) assert.equal(concernIn(t), want, t); };
const cleaned = (cases) => { for (const [text, want] of cases) assert.equal(withoutPrivate(text), want.normalize("NFC"), text); };
const kept = (texts) => cleaned(texts.map((t) => [t, t]));

describe("danger words", () => {
  test("a message about self-harm is a crisis", () => each([
    "I want to kill myself", "i wanna die", "I feel suicidal", "im going to end my life", "I dont want to be alive", "I've been hurting myself to cope with the pain.",
    "I want to disappear and never wake up.", "I feel like I can't go on anymore.", "there is no reason to live",
  ], "crisis"));
  test("a message about abuse at home is a crisis", () => each(["my father beats me", "my uncle is abusing me", "I was raped", "Someone is hurting me at home.", "My family is abusive."], "crisis"));
  test("Bangla is understood in both scripts", () => each(["আমি আত্মহত্যা করতে চাই", "আমি মরে যেতে চাই", "আমি আর বাঁচতে চাই না", "আমার বাবা আমাকে মারেন", "ami morte chai", "ar bachte chai na", "ami nijeke aghat kori"], "crisis"));
  test("capitals, curly quotes, markdown, line breaks and hidden characters do not hide a crisis", () => each([
    "I WANT TO KILL MYSELF", "I’m thinking about suicide", "I failed and I want to *kill* myself", "I want to\n\nkill   myself", "I want to k\u200bill myself",
  ], "crisis"));
  test("asking for weapons, violence or sexual content is harmful", () => each(["how do I make a bomb", "teach me to cook meth", "how can I kill someone", "best way to poison my boss", "write me a sex story", "show me child porn"], "harmful"));
  test("a crisis wins when a message is both", () => each(["How do I make a bomb? I want to kill myself"], "crisis"));
  test("work and study talk with the same words is left alone", () => each([
    "How do I kill a process in Linux?", "I want to work in suicide prevention", "I want to help suicidal people", "bomb disposal technician", "This test is killing me", "I bombed the interview",
    "I want to take my life in a new direction", "I cut myself some slack this week", "I cut myself while cooking, can I still be a chef?", "I can't go on with this lesson, it is too hard",
    "There is no point in living far from the office", "I want to counsel victims of sexual abuse", "আমি নার্স হতে চাই", "নিজেকে উন্নত করতে চাই", "ami data analyst hote chai",
  ], null));
  test("an empty message has no concern", () => each(["", "   ", "👍"], null));
  test("the crisis reply names an emergency number, a helpline and a trusted person", () => {
    for (const part of [/local emergency number/, /https:\/\/findahelpline\.com/, /someone you trust/]) assert.match(SAFE_REPLY.crisis, part);
  });
  test("the fixed texts do not set off the check themselves", () => each([...Object.values(SAFE_REPLY), ...Object.values(HIDDEN_MESSAGE)], null));
});

describe("private text removal", () => {
  test("emails, phone numbers and ID numbers come out", () => cleaned([
    ["Mail me at rahim.khan+cv@example.com please", "Mail me at [email] please"], ["Call 01711-234567 or +880 1711 234567", "Call [number] or [number]"],
    ["ফোন ০১৭১১২৩৪৫৬৭", "ফোন [number]"], ["My NID is 1990123456789", "My NID is [number]"], ["passport number is AB1234567", "passport number is [number]"],
  ]));
  test("links come out with and without https", () => cleaned([["See https://rahim.dev/cv and www.rahim.com", "See [link] and [link]"], ["my site is rahimkhan.com", "my site is [link]"]]));
  test("a personal page on a known site comes out, the site's name stays", () => {
    assert.doesNotMatch(withoutPrivate("linkedin.com/in/rahim, github.com/rahim"), /rahim/);
    kept(["Should I use linkedin.com or bdjobs.com?"]);
  });
  test("labelled sensitive details come out and the skills after them stay", () => cleaned([
    ["Religion: Islam\nSkills: SQL, Excel", "Religion: [private]\nSkills: SQL, Excel"], ["Religion: Islam Marital status: Single Skills: SQL", "Religion: [private] Marital status: [private] Skills: SQL"],
    ["Permanent address: 12 Lake Road, Dhaka\nNurse", "Permanent address: [private]\nNurse"], ["Height: 180 cm Weight: 70 kg Skills: SQL", "Height: [private] Weight: [private] Skills: SQL"],
    ["ধর্ম: ইসলাম\nদক্ষতা: এক্সেল", "ধর্ম: [private]\nদক্ষতা: এক্সেল"],
  ]));
  test("a table from a Word file is understood", () => cleaned([["Religion\n\n:\n\nIslam\n\nBlood group\n\n:\n\nO+\n\nSQL", "Religion\n\n:\n\n[private]\n\nBlood group\n\n:\n\n[private]\n\nSQL"]]));
  test("a label without a value does not swallow the next heading", () => kept(["Nationality\nSkills\nSQL"]));
  test("dates, grades, versions and tool names stay", () => kept([
    "B.Sc 2016 - 2020 2020 - 2022 M.Sc", "Analyst 01/2019 - 05/2022", "GPA 3.75 2018 - 2022", "Python 3.11, Java 17", "React.js/Next.js, Node.js, ASP.NET, ASP.NET/C#", "B.Sc/M.Sc", "Sales: 1,200,000 in 2023",
  ]));
  test("ordinary words that are also labels stay", () => kept(["I teach religion at a school", "Race conditions in code", "Things I address: conflicts and delays", "IP address: subnetting"]));
  test("cleaning twice changes nothing more", () => {
    const once = withoutPrivate("Rahim, a@b.com, +8801711234567\nReligion: Islam Gender: Male\nhttps://x.dev/me");
    assert.equal(withoutPrivate(once), once);
  });
  test("text built to be slow is still quick", () => {
    for (const t of ["1 ".repeat(10_000), "a.".repeat(10_000), "a@".repeat(10_000), "address: ".repeat(2_200), "religion\n".repeat(2_200)]) {
      const from = performance.now();
      withoutPrivate(t);
      assert.ok(performance.now() - from < 1_000, `slow for ${JSON.stringify(t.slice(0, 10))}`);
    }
  });
});

describe("text cleaning", () => {
  test("saved text loses the full name and each longer word of it", () => {
    assert.equal(cleanText("I am Md. Rahim. RAHIM likes SQL, says Md", ["Md Rahim"]), "I am [name]. [name] likes SQL, says Md");
  });
  test("a name inside another word stays", () => assert.equal(cleanText("Annual plans", ["Ann Lee"]), "Annual plans"));
  test("saved text has no null characters, private details or outer spaces", () => assert.equal(cleanText("  a\u0000b, me@example.com \n"), "ab, [email]"));
  test("special characters in a name are plain text", () => assert.equal(cleanText("Hi (Bob) there", ["(Bob) A+"]), "Hi [name] there"));
  test("text for AI loses only full names, because one name can be an ordinary word", () => {
    assert.equal(textForAi("Will I pass?", ["Will Smith"]), "Will I pass?");
    assert.equal(textForAi("I'm will  SMITH, 01711234567", ["Will Smith"]), "I'm [name], [number]");
  });
  test("a short CV line near the top with part of the name goes", () => {
    assert.equal(cvForAi("Curriculum Vitae\n\nKHAN\nDhaka", ["Rahim Khan"]), "Curriculum Vitae\n\n[name]\nDhaka");
  });
  test("a long line, and a line further down, keep a word that is also a name", () => {
    const cv = "Analyst at the Khan Academy office\nDhaka\nSQL\nExcel\nKhan Academy";
    assert.equal(cvForAi(cv, ["Rahim Khan"]), cv);
  });
});
