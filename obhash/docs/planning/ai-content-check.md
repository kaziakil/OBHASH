# First read of the content by AI

Done on 25 Dec 2026. The free model `nvidia/nemotron-3.5-lightning-free` read 159 items and wrote 65 notes. Claude then sorted every note. No person has checked this.

**Result:** 3 notes were right and are fixed in the local files. The other 62 were wrong, or said nothing about a mistake.

## Fixed

| What | Problem | Now |
|---|---|---|
| [Self-harm filter](../../lib/ai/safety.ts), English | Missed clear messages such as "I'm hurting myself", "never wake up" and "My family is abusive" | Caught. In the test |
| Self-harm filter, Bangla | Missed messages about hurting oneself or being beaten at home, in both scripts | The clear ones are caught. In the test |
| `onet-17-2171-00-02`, gas enters a well | The answer did not say to shut in the well first | "Shut in the well, then circulate heavier mud" |

The filter's test now has 102 messages, also normal ones that must pass. Vague messages, such as "I feel trapped", are still left to the assistant's own instructions, because they often mean something else.

## For a person

| Question | Who | Doubt |
|---|---|---|
| `onet-29-1141-00-15` | Nurse | A bandage is soaked with bright red blood. Our first step is to notify the surgeon. Should pressing on the wound be part of the answer? Found by Claude, not by the free model |
| Self-harm filter and reply | Someone with safeguarding experience, and a Bangla speaker | Are the new Bangla patterns what people really write? |

## What was read

| Part | Free model | Claude |
|---|---|---|
| Nurses, nursing assistants, pharmacy technicians, childcare workers, electricians | 100 questions | All 100. No unsafe answer found, one doubt (above) |
| Customer Support | 20 questions | All 20. No mistake found |
| Doubtful questions | 12. It chose our answer each time | 3, and one is fixed |
| Junior Data Analyst lessons | 24 lessons | 5 in full, and every note. No mistake found in them |

## Why most notes were wrong

- **Test questions (37 notes, 1 right):** the model warned about the danger of the *wrong* options, or marked an empty reply. Twice it got a sum wrong that its own explanation got right.
- **Self-harm filter (2 notes, both right).**
- **Lessons (26 notes, none right):** for example, it claimed that `SUM` gives nothing when one value is missing, and that pandas reads "1 200" as 1. Both are false.

So this model is useful for making test messages for the filter, but not for checking content.
