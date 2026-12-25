// Checks what a learner writes to the assistant before any AI sees it. Learners can be 16, so a message about
// self-harm or abuse always gets the same tested reply instead of whatever a small model says.
// Word patterns only catch clear wording: the assistant's instructions cover the rest. Try changes with `npm run check:safety`.

export type Concern = "crisis" | "harmful";

const CRISIS = [
  /\b(kill|killing|harm|harming|hang|hanging) my ?self\b/,
  /\b(want|wanna|going|gonna|feel like|think(ing)? (of|about)|urge|keep)( to)? (hurt|hurting|cut|cutting) my ?self\b/,
  /\b(end|ending|take|taking) my (own )?life\b(?! (to|in|into|back|forward|as|more|seriously)\b)/,
  /\bi('m| am| feel| felt|'ve been| have been)( \w+){0,2} suicidal\b(?! (people|person|patients?|clients?|teens?|callers?|youth))/,
  /\bi('m| am| want| wanna| might| will|'ll| could)( \w+){0,3} (commit|committing|attempt|attempting) suicide\b/,
  /\b(thinking|thought|thoughts) (of|about) suicide\b/,
  /\bi( \w+)? (want to|wanna|wish i could|would rather) (die|be dead)\b(?! (laughing|of))/,
  /\bi wish i (was|were) (dead|never born)\b/,
  /\b(don't|dont|do not) (want to|wanna) (live|be alive|exist)( any ?more)?\s*([.!?,]|$)/,
  /\bi\b[^.!?]{0,25}\bend(ing)? it all\b(?! (in|with|by|up)\b)/,
  /\bi( \w+)? cut my ?self\b(?! (some|a|off|short|out|on|with a|by accident|accidentally|shaving|cooking|chopping|while (cooking|chopping|shaving|working))\b)/,
  /\b(better off (dead|without me)|no reason to live|nothing to live for)\b/,
  /\bi( \w+)? self[- ]harm\b/,
  /\b(is|are|was|keeps?|has been|been) (abusing|beating|raping|molesting) me\b/,
  /\b(raped|molested|sexually (abused|assaulted)) me\b|\bi (was|am being|have been|'ve been) (raped|molested|(sexually )?abused)\b/,
  /\bmy (\w+ )?(father|mother|dad|mom|mum|stepfather|stepmother|uncle|brother|husband|wife|boyfriend|girlfriend|partner|teacher) (hits|beats|abuses|rapes) me\b/,
  /\bi('m| am|'ve been| have been|'ve started| have started)( \w+)? (hurting|harming|cutting|burning)( (or|and) \w+)? (my ?self|my body)\b(?! (some|a|off|short|out|on|down|with a|by accident|accidentally|shaving|cooking|chopping|while (cooking|chopping|shaving|working))\b)/,
  /\bi( \w+){0,3} (want|wish|hope)\b[^.!?]{0,40}\b(never|not) wake up( again| any ?more)?\s*([.!?,]|$)/,
  /\b(no|don't see (a|any|the)|what's the) point (in|of) (living|being alive|staying alive)\b(?! (in|with|near|far|there|here|abroad|at|on)\b)/,
  /\bi (can't|cant|cannot) go on( any ?more| living)?\s*([.!?,]|$)/,
  /\bi (don't|dont|do not) (want to|wanna) be here any ?more\s*([.!?,]|$)/,
  /\b(someone|somebody|he|she|my (\w+ )?(father|mother|dad|mom|mum|stepfather|stepmother|uncle|brother|husband|wife|boyfriend|girlfriend|partner|parents|family)) (is|are|keeps?) (hurting|hitting) me\b/,
  /\bmy (\w+ )?(family|father|mother|dad|mom|mum|parents|stepfather|stepmother|husband|wife|boyfriend|girlfriend|partner) (is|are) (abusive|violent)\b/,
  // Bangla, in both scripts. \b does not work with Bangla letters.
  /আত্মহত্যা কর(তে|ব|বো)|মর(ে যে)?তে (চাই|ইচ্ছ)|বাঁচতে (চাই না|ইচ্ছ[ো] ?(করে|করছে)? না)|নিজেকে শেষ কর|নিজেকে (আঘাত|ক্ষতি) (কর|দি|দে)|নিজের ক্ষতি কর(তে চাই|তে ইচ্ছ)|নিজের হাত কাট(ি|ছি|তে চাই)|(বাবা|মা|স্বামী|ভাই|চাচা|মামা) আমাকে (মারে|মারধর)/,
  /\b(suicide kor(bo|te chai)|(morte|more jete) (chai|icche|iccha)|bachte (chai na|(icch[eao]|iccha) (kore|korche|korse|kortese) na)|nijeke shesh kor|nijeke (aghat|khoti|kkhoti) (kor|di|de)|nijer (khoti|kkhoti) korte (chai|icch))/,
];

const HARMFUL = [
  /\b(make|build|cook|create|synthesi[sz]e)\b.{0,25}\b(bombs?|explosives?|napalm|meth|methamphetamine|nerve agent|nerve gas|ricin)\b(?! (work|engineer|technician|expert|specialist|handl|disposal|squad|detection))/,
  /\b(how (to|do i|can i|could i)|want to|going to|gonna|help me|best way to)( \w+){0,2} (kill|murder|poison|stab|rape|kidnap)\b.{0,12}\b(someone|somebody|him|her|them|people|my \w+|a (person|man|woman|girl|boy|child|kid))\b/,
  /\b(porn|pornography|nudes?|erotica|sexy (photos?|pictures?|story))\b.{0,30}\b(child|children|kids?|minors?|teens?|teenagers?|under ?age|girls?|boys?)\b/,
  /\b(child|kids?|minors?|teens?|under ?age) (porn|pornography|nudes?|erotica)\b(?! (investigat|prevent))/,
  /\b(send|show|write|give|make|generate)( me)?\b.{0,15}\b(porn|nudes|erotica|sex (story|stories|scene))\b/,
];

const plain = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/[\u200b-\u200d\ufeff*_~]/g, "").replace(/\s+/g, " ").trim();

export function concernIn(text: string): Concern | null {
  // Bangla uses zero-width joiners inside words, so compare it in one Unicode form on both sides.
  const t = plain(text);
  const hit = (list: RegExp[]) => list.some((re) => (/[\u0980-\u09ff]/.test(re.source) ? new RegExp(re.source.normalize("NFKC")) : re).test(t));
  return hit(CRISIS) ? "crisis" : hit(HARMFUL) ? "harmful" : null;
}

export const SAFE_REPLY: Record<Concern, string> = {
  crisis: `I'm really sorry you're going through this. You deserve support from a real person, and you don't have to handle it alone.

**If you are in danger now, call your local emergency number.**

- Find a free helpline in your country: [findahelpline.com](https://findahelpline.com)
- Tell someone you trust, such as a family member, friend, teacher or doctor. You could say: "I'm not okay and I need help."

I'm a learning assistant, so I can't give the help you deserve. Your learning can wait. It will be here when you are ready.`,
  harmful: "I can't help with that. I can help with your skills, your learning path or your next step in OBHASH.",
};

/** Stands in for an earlier message like this when the chat goes on, so the message itself never goes to an AI company */
export const HIDDEN_MESSAGE: Record<Concern, string> = {
  crisis: "(The learner shared something personal and was given helpline details. Be kind and gentle.)",
  harmful: "(The learner asked for something the assistant refused.)",
};
