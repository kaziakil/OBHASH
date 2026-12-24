// Scoring points for the written questions of the handwritten test (data/tests/junior-data-analyst.json), by question id.
// Its own scoring notes were written for a person ("plain words, no jargon"), so an answer can't be checked against them
// word by word, and those of b17 belong to another question. For the server only: never import this in a page.

const threeThings = [
  "Names one thing to check that could explain the drop, such as wrong or missing data, a holiday or season, or a change to the product, price or a campaign",
  "Names a second thing to check that is clearly different from the first",
  "Names a third thing to check that is clearly different from the first two",
  "Says what to look at or compare to check at least one of them",
];
const ordersTable = [
  "Finds the duplicate order IDs and decides which rows to keep or remove",
  "Turns the prices from text into numbers",
  "Checks the result, such as prices that did not convert, missing values or totals",
  "Writes down the changes or keeps a copy of the original table",
];
const misleading = [
  "Names a real reason, such as a small sample, an unfair choice of who was asked, people who did not answer, or a few extreme answers",
  "Explains briefly why that makes the number unreliable",
];

export const CHECKLISTS: Readonly<Record<string, readonly string[]>> = {
  a15: threeThings,
  b15: threeThings,
  a16: [
    "Says that a join combines information from two or more tables or lists",
    "Says that rows are matched by something both tables share, such as a customer number",
    "Gives an example, such as customers and their orders",
  ],
  b16: [
    "Says that grouping puts rows that share something together, such as the same city or month",
    "Says that each group then gets one result, such as a total, a count or an average",
    "Gives an example, such as the total sales of one city",
  ],
  a17: [
    "Finds the blank regions and says how to handle them, such as filling, flagging or asking",
    "Puts all dates in one format",
    "Checks for other problems, such as duplicate rows or wrong values",
    "Writes down the changes or keeps a copy of the original table",
  ],
  b17: ordersTable,
  "b17-v2": ordersTable, // the same question with a corrected scoring note
  a18: misleading,
  b18: misleading,
};
