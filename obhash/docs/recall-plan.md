# Role search: recall@k plan

We measure how well the role search finds the right job, then improve it one step at a time. A change stays only if the score goes up.

**Status, 23 Dec 2026:** the test, spelling correction, our own word list and a better order for "teacher" are built and pushed on `develop`. None of it is live: on the live site, "nurze" and "darji" still find nothing. A person still has to review the correct answers, so all scores are drafts.

## Words we use

- **Recall@k:** of all the correct jobs, how many are in the first k results. If 3 of 4 correct jobs are in the first 5, recall@5 is 75%.
- **First is ok:** how often the first result is a correct job.
- **MRR:** 1 when the first correct job is at the top, 0.5 when it is second, 0 when it is missing. The table shows the average.
- **No results / wrong only:** searches that find nothing, or only wrong jobs.

## How the test works

`npm run eval:search` runs the real search code (`lib/roles/search.ts`) on `data/onet-roles.json`, the file our database is loaded from. It needs no database, AI or learner data.

The 116 searches are in `data/eval/role-search.json`, each with 1 to 5 correct jobs:

| Group | Searches | Example |
|---|---|---|
| `title` | 27 | "nurse" |
| `everyday` | 33 | "help old people at home" |
| `typo` | 26 | "acountant" |
| `local` | 30 | "darji", "cng driver" |

- The correct answers were written by AI from the list of job titles, before the search was run.
- Every third search is in the **check** part. Its failures are hidden, and we design changes only on the **tune** part. If only "tune" improves, the change does not really help.
- `npm run eval:search -- --review` prints every search with its correct jobs.

## The blind test

We wrote both the 116 searches and the word list, so that test can no longer judge the list. `data/eval/role-search-blind.json` has 70 more searches (35 local, 35 everyday), written by a separate AI agent that had not seen our list, our search code or the first test.

- `npm run eval:search -- --blind` prints its scores, but not its searches. **Don't read the file and fix its searches one by one**, or the score means nothing. When someone has done that, write a new blind test.

## Results

**Blind test (the number to trust):**

| | Original search | Now |
|---|---|---|
| A correct job in the top 5 | 9% | **81%** |
| Recall@5 | 7% | **60%** |
| MRR | 0.09 | 0.81 |
| No results | 60 of 70 | 11 of 70 |
| Local: a correct job in the top 5 | 0% | 91% |
| Everyday: a correct job in the top 5 | 17% | 71% |

Recall@5 is lower than "a correct job in the top 5" because many searches have several correct jobs, and we often show only some of them.

**First test, recall@5** (use it to notice when a change breaks something):

| | Original | With spelling correction | With the word list | With the new order |
|---|---|---|---|---|
| `title` | 87% | 87% | 95% | 98% |
| `everyday` | 36% | 41% | 94% | 94% |
| `typo` | 0% | 79% | 85% | 88% |
| `local` | 10% | 10% | 99% | 99% |
| **All** | **33%** | **52%** | **93%** | **95%** |

The new order did not change the blind test's recall@5 (60%) or "a correct job in the top 5" (81%).

## Steps

- [x] **1. Test set:** 116 draft searches
- [x] **2. Script:** recall@5, recall@20, MRR and the failed searches
- [x] **3. First score:** 33% recall@5
- [x] **4. Spelling correction:** if a search finds nothing, each unknown word is replaced by the closest word in our job titles. It only runs when nothing was found
- [ ] **5. Review the correct answers** and the words in `local-words.ts` (a person who knows Bangla). Then set `reviewed` to `true` in the test file and score again
- [x] **6. Local and everyday words:** `lib/roles/local-words.ts` has names ("darji", "দর্জি") and plain descriptions for 225 of the 922 jobs. Bangla script also works now: before, the search removed every Bangla letter. Words like "job" and "want to" are ignored when the full text finds nothing
- [x] **7. Better order for "teacher":** school teachers now come before university teachers. Equal matches are sorted by title length, and we now ignore "Except ..." in a title and put ", Postsecondary" titles last. Still open: "driver" does not show truck drivers in the top 5, and "engineer" shows engineering teachers first
- [ ] **8. Search by meaning:** for everyday descriptions that no word list covers. 9 of the 35 in the blind test still find nothing. Use `pgvector` in our Neon database, not a separate vector database. It needs an AI model to turn text into numbers, so check cost and privacy first

## Tried and dropped

- **Preferring words of the same length** when two corrections are equally close. It fixed "laywer" but broke a search in the check part. The total did not change.

- **Putting every "Except ..." title first.** It moved school teachers up as well, but put unusual jobs at the top for "engineer", "clerk" and "operator".

## Known limits

- Both tests are small. One search is worth about 1 point, so ignore small changes. AI wrote both, not real learners.
- 697 jobs have no local words yet.
- A corrected search can show wrong jobs where it used to show nothing. "laywer" becomes "layer". People always pick from a list, so nothing is chosen for them.
- Spelling correction took about 130 ms on a developer's laptop. It only runs when a search finds nothing.
