// Reads the questions out of the AI writer's reply (lib/assessment/generate.ts). Pure, without imports, so
// scripts/check-question-rules.mjs can test it.

/** One question as the model writes it, after readJson has filled any missing fields */
type ModelQuestion = { skill: string; prompt: string; options: string[]; answerIndex: number; rubric: string };

/**
 * JSON.parse that also accepts the model's habits that are not valid JSON:
 * - opening the options list twice and closing it once ("options":[["a","b","c","d"],"answerIndex":1)
 * - round brackets around the options ("options":[("a","b","c","d")])
 */
function parseLoose(text: string): unknown {
  try { return JSON.parse(text); } catch {
    return JSON.parse(text
      .replace(/("options"\s*:\s*\[)\s*\(\s*(?=")/g, "$1").replace(/"\s*\)\s*\](?=\s*[,}])/g, '"]')
      .replace(/("options"\s*:\s*)\[\s*\[/g, "$1[").replace(/\]\s*\](\s*,\s*"answerIndex")/g, "]$1"));
  }
}

/** The model's JSON, even when wrapped in a code fence or followed by chatter. Fields are checked one by one later. */
export function readJson(reply: string): { questions: ModelQuestion[] } | null {
  const text = reply
    // The model often closes a question after its options, and puts the answer behind it or in brackets of its own: join the two again.
    .replace(/\]\s*\}\s*,\s*(?:\{\s*)?(?="(?:answerIndex|rubric)"\s*:)/g, "],")
    // A quote too many after the options, and a list that is closed but never opened
    .replace(/"\s*\]"\s*,\s*(?="answerIndex"\s*:)/g, '"],')
    .replace(/("options"\s*:\s*)(?="(?!\[)[^[\]{}]*"\s*\])/g, "$1[");
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  let list: unknown[];
  try {
    const raw = parseLoose(text.slice(start, end + 1)) as { questions?: unknown };
    list = Array.isArray(raw.questions) ? raw.questions : [];
    // With "questions" in the reply more than once, JSON.parse keeps only the last list.
    const all = salvage(text);
    if (all.length > list.length) list = all;
  } catch {
    // One bad question (often an unescaped " in quoted speech) breaks the whole reply: keep the questions that parse.
    list = salvage(text);
    if (!list.length) return null;
  }
  return {
    questions: list.map((q) => {
      const o = (q && typeof q === "object" ? q : {}) as Record<string, unknown>;
      return {
        skill: typeof o.skill === "string" ? o.skill : "",
        prompt: typeof o.prompt === "string" ? o.prompt : "",
        options: Array.isArray(o.options) ? o.options.flat().map(String) : [], // flat: sometimes a list inside a list
        answerIndex: Number(o.answerIndex ?? -1),
        rubric: Array.isArray(o.rubric) ? o.rubric.join("; ") : typeof o.rubric === "string" ? o.rubric : "",
      };
    }),
  };
}

/** Each question object that parses on its own, from a reply whose JSON as a whole is broken */
function salvage(text: string): unknown[] {
  // From "skill" on, not from its {: the model sometimes leaves that bracket out.
  const starts = [...text.matchAll(/"skill"\s*:/g)].map((m) => m.index!);
  return starts.flatMap((from, k) => {
    const limit = starts[k + 1] ?? text.length;
    // Try each closing brace before the next question, shortest first.
    for (let to = text.indexOf("}", from); to !== -1 && to < limit; to = text.indexOf("}", to + 1)) {
      try { return [parseLoose(`{${text.slice(from, to + 1)}`)]; } catch { /* try a longer slice */ }
    }
    return [];
  });
}
