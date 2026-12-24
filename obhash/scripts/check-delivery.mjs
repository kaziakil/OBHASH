// Checks lib/interview/delivery.ts: words, pace and filler words. Run: npm run check:delivery
import { deliveryOf, fillerCount, paceOf, totalDelivery, wordCount } from "../lib/interview/delivery.ts";

const wrong = [];
let checks = 0;
const check = (name, got, want) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(`${name}\n  expected ${JSON.stringify(want)}\n  got      ${JSON.stringify(got)}`);
};

check("words", wordCount("  I cleaned  40 rows.\nThen I checked them - twice "), 9);
check("no words", wordCount(" - ... "), 0);
check("words in another script", wordCount("আমি প্রথমে তথ্য যাচাই করি"), 5);

check("fillers", fillerCount("Um, I uh checked it, you know, and basically erm fixed it. Ummm."), 6);
check("like and actually are normal words", fillerCount("I like data and I actually use it"), 0);
check("not inside a word", fillerCount("The album, a number, human, uhuru, term"), 0);
check("over a line break", fillerCount("you\nknow"), 1);

check("typed answer", deliveryOf("", 0), undefined);
check("silence", deliveryOf(" ", 12), undefined);
check("spoken answer", deliveryOf("um I checked it", 6.04), { seconds: 6, words: 4, fillers: 1 });
check("within the server's limits", deliveryOf("um ".repeat(5000), 9999), { seconds: 3600, words: 2000, fillers: 2000 });

check("pace", paceOf({ seconds: 30, words: 65 }), 130);
check("too short for a pace", paceOf({ seconds: 4.9, words: 12 }), null);
check("two recordings add up", paceOf(deliveryOf("one two three four five six", 2 + 4)), 60);

check("all typed", totalDelivery([undefined, undefined]), null);
check("total skips typed answers", totalDelivery([{ seconds: 10, words: 20, fillers: 1 }, undefined, { seconds: 20, words: 40, fillers: 0 }]),
  { answers: 2, seconds: 30, words: 60, fillers: 1 });

if (wrong.length) { console.error(`${wrong.length} wrong:\n\n${wrong.join("\n\n")}`); process.exit(1); }
console.log(`OK: ${checks} checks`);
