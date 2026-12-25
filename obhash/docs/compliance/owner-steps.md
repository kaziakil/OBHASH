# Steps only the project owner can do

Highest risk first. Supplier pages and menu names were read on **25 Dec 2026**, from public help pages and not from our accounts. **(not checked)** means no official page confirmed it. Minutes are estimates for a person.

**This repository is public.** Write "done", the date and the role in the log of [S9](s9-soc-2.md). Access lists, names, results with numbers and open weaknesses go in private notes.

| Step | Minutes |
|---|---|
| 1. Two-step sign-in and access lists | 50 |
| 2. AI providers and data agreements | 60, plus waiting for replies |
| 3. Neon sign-in settings | 20 |
| 4. Restore test | 30 |
| 5. GitHub protection | 15 |
| 6. AI limit and alerts | 20 |
| 7. Test security report | 10 |
| 8. Breach practice | 20 |

## 1. Two-step sign-in and access lists

Use an authenticator app or a passkey. Keep recovery codes in a password manager, not in email or the project. Start with Google if you use it to sign in to the others.

| Account | Where to click | Min. | It worked when |
|---|---|---|---|
| Google | myaccount.google.com > Security & sign-in > Turn on 2-Step Verification ([help](https://support.google.com/accounts/answer/185839)) | 5 | The page shows it is on |
| GitHub | Profile picture > Settings > Password and authentication > Enable two-factor authentication ([help](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication)) | 5 | The page shows it is on, and the codes are saved |
| Vercel | Account settings > Authentication > authenticator app. Vercel requires one from everybody by 20 Jan 2027 ([help](https://vercel.com/docs/two-factor-authentication)) | 5 | 2FA shows "Active" or "Enabled" |
| Neon | Account settings > Two-factor authentication > Set up. Neon has **no recovery codes**, so add a passkey too ([help](https://neon.com/docs/manage/accounts)) | 5 | Both are listed |
| Domain | DNS is at Cloudflare: My Profile > Authentication > Set up ([help](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/)). If the domain was bought elsewhere, do that account too (not checked) | 10 | Both accounts ask for a code |

Then sign out and in once on each account. It must ask for the second step, or for the Google or GitHub account that has it.

**Access lists (20 min.).** For each account, write the person, role, reason and date in private notes. Remove everyone who has no reason today.

- **GitHub:** repository > Settings > Collaborators & teams > Remove. Also look at Deploy keys and installed apps (not checked).
- **Vercel:** team > Settings > Members > … > Remove from Team. Delete old access tokens (not checked).
- **Neon:** organization > People, and the project's collaborators. Delete old API keys (menu not checked).
- **Google Cloud:** IAM & Admin > IAM. Look at people and service accounts (not checked).

## 2. AI providers and data agreements

**Do the first one today (2 min.):** Vercel > Team Settings > Data Preferences > **Opt-Out**. On the free Hobby plan, sharing data for AI training is on by default. On paid Pro it is off ([Vercel](https://vercel.com/changelog/updates-to-terms-of-service-march-2026)). It worked when the page still shows Opt-Out after a reload. This does not change what the AI models below do.

### What the current AI providers say

| Model | What the official page says | Data agreement |
|---|---|---|
| Flint (assistant backup) | "Training is a condition of use", and do not submit personally identifying information ([Recursive terms](https://recursive.com/legal/model-terms), updated 21 Oct 2026). Another part of that page says a platform setting can block training. It does not name Flint or Vercel | Ask by email, says the page |
| Nemotron free (CV backup, assistant) | "The provider may retain prompts and responses for model improvement" ([Vercel](https://vercel.com/ai-gateway/models/nvidia/nemotron-3.5-lightning-free)). NVIDIA's [trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf) say no production use and no personal data unless allowed. Ask if these terms cover our use | Not found |
| Schematron (CV) | Inference.net says it never trains on content under its [no-storage policy](https://inference.net/zero-data-retention/), with exceptions. But [Vercel](https://vercel.com/ai-gateway/models/inference-net/schematron-v2-turbo) lists no storage as "No". Ask which one is true for requests through Vercel | Ask by email, says the policy |

### Choose a provider (30 min.)

1. Look for a model whose provider does not train on prompts: [Vercel's list](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training). A provider with an unknown policy is refused.
2. Ask each provider: Do you train on our texts? Do you keep them, and how long? Which country? Which other companies see them? Is there a data agreement? May people aged 16 and 17 use it? Can we delete data?
3. Ask the build team to test the chosen models with made-up text and `disallowPromptTraining` on.
4. Only after that, turn it on for everyone: AI Gateway > Settings > Restrictions > Disallow Prompt Training > Save. The team-wide switch needs paid Pro or bought credits. **Today it would stop CV reading and the assistant**, because all three models were refused on 23 Dec 2026.

It worked when a made-up CV and one assistant question still get an answer with the switch on.

### Data agreements (30 min.)

| Supplier | What the official page says | Do or ask |
|---|---|---|
| Neon | Its [answer page](https://neon.com/faqs/neon-dpa-gdpr-compliance) says the [Databricks data agreement](https://www.databricks.com/legal/dpa) is part of the terms. Free plan: not found. Security reports are for paid customers, at the [Trust Center](https://trust.neon.com/) | Does it cover the free plan? |
| Vercel | The [data agreement](https://vercel.com/legal/dpa) names Pro and Enterprise. Free plan: not found. The companies it uses are listed at [security.vercel.com](https://security.vercel.com) | Which plan are we on? If free, what covers us? |
| Google Cloud | Accept the [data agreement](https://cloud.google.com/terms/data-processing-addendum) in IAM & Admin > privacy page > Review and Accept, unless our terms already include it ([help](https://support.google.com/cloud/answer/6329727?hl=en), an older page). Google "will not use Customer Data to train" AI without permission ([terms](https://cloud.google.com/terms/service-terms), "Training Restriction") | Accept or confirm, and save the date |

It worked when each supplier in [S2](s2-gdpr.md), record 1, has a link, a date and "accepted", "not offered" or "asked on". Whether an agreement is enough is a question for a lawyer.

## 3. Neon: only Google sign-in

Open the project and choose the `production` branch. Neon's own pages name the menu both **Settings > Auth** and **Settings > Better Auth**. These are live settings, so choose a quiet time.

1. **Our own Google client (10 min.).** Under OAuth providers, look at Google. Neon's shared keys are only for development. If they are in use:
   - In Google Cloud, make an OAuth client of the type "Web application" (menu not checked). Under Authorized redirect URIs, paste the exact address that Neon shows. It ends in `/callback/google`.
   - The menu way is to remove Google and add it again, so nobody can sign in for a moment. The [Neon command](https://neon.com/docs/auth/guides/setup-oauth) `oauth-provider update` has no gap.
   - It worked when `neon neon-auth oauth-provider list` shows `standard`, not `shared`, and Google's sign-in page shows our app's name.
2. **Only Google (5 min.).** Remove other OAuth providers. Turn off email and password. We found no official page with the menu for this. `neon neon-auth config email-password get` shows the setting. The [command page](https://neon.com/docs/cli/neon-auth) lists `update --enabled`, but gives no example for turning it off. Also look for email codes and magic links with `neon neon-auth plugins list` (not checked).
3. **Trusted domains (5 min.).** Auth > Configuration > Domains ([help](https://neon.com/docs/auth/guides/configure-domains)). Keep only our live address, with `https://` and no `/` at the end. Turn **Allow Localhost** off, unless local sign-in uses this branch.

It worked when you can sign out and in with Google on the live site, in a private window.

## 4. Restore test

This never changes or reads the live branch: it makes two copies and compares them. The free plan keeps only [6 hours](https://neon.com/docs/introduction/history-window) of history. **Never use "Backup & Restore" or "Restore from history" for this test:** they overwrite the chosen branch.

1. Write down the start time. Neon > Branches > **New branch**, parent `production` ([help](https://neon.com/docs/manage/branches)).
2. Name it `restore-test`. Choose **Branch data and schema from a past point in time**, 2 hours ago. Set Auto-delete to 1 day. Create.
3. Make a second one, `restore-compare`, with **Branch data and schema** (the newest data) and the same Auto-delete.
4. In the SQL Editor, **check the branch name at the top** (place not checked). Run this on both copies. It only counts rows:

```sql
select table_schema, table_name, (xpath('/row/c/text()', query_to_xml(
  format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text::int as total
from information_schema.tables
where table_type = 'BASE TABLE' and table_schema in ('public', 'neon_auth') order by 1, 2;
```

5. Compare: the same tables in both, including `neon_auth` and `_prisma_migrations`. Row counts are equal, or differ only by what happened in those 2 hours. Then open one lesson and one question and check that the text is whole.
6. Write down the end time. That is how long a restore takes, without connecting the app.
7. **Clean up:** delete both copies (Branches > the branch > ⋮ > Delete). Check the name twice. They hold real personal data, so don't put their address in an `.env`, export them or share them.

It worked when both copies are gone, `production` is still there, and the date, minutes and "complete" or "not complete" are in the S9 log. CV files are not in this test: they have no backup.

## 5. GitHub: protect the code

1. **Branches (8 min.).** Repository > Settings > Rulesets > New ruleset > New branch ruleset ([help](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)).
   - Enforcement: **Active**. Targets: `main` and `develop`.
   - Turn on **Require a pull request before merging**, **Block force pushes** and **Restrict deletions**. Set approvals to 0 while there is no second person, or nobody can merge.
   - Leave **Require status checks** off. Our automatic checks are off by the owner's decision, so a required check would block every change.
   - From now on, direct pushes to both branches are refused. Run the checks on your computer before you merge.
2. **Alerts (5 min.).** Settings > Advanced Security. Enable **Dependabot alerts**, **Secret Protection**, then **Push protection** in it ([help](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/prevent-future-leaks/enabling-push-protection-for-your-repository)).

It worked when the ruleset shows Active for both branches and the three settings offer "Disable" (label not checked). Don't test with a real secret. Read any alert that is already there the same day, and change a leaked secret first.

## 6. AI spending limit and alerts

1. **AI limit (5 min.).** Vercel > AI Gateway > Budgets > Add budget, at the top for the **team** ([help](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets)). A project budget can miss requests made with our API key. Choose an amount you can afford to lose, monthly, with emails at 50%, 75% and 100%. At the limit, AI requests stop until the next month. It worked when the page shows the amount and the spending so far.
2. **Failed jobs (10 min.).** Our own email alert covers jobs that fail. Set `RESEND_API_KEY`, `ALERT_EMAIL_TO` and `ALERT_EMAIL_FROM` in Vercel and release. A job that never starts sends nothing, so look once a month: project > Observability > Schedules > Cron Jobs > View Logs. Step 7 shows if the email works.
3. **Errors and hosting costs (5 min.).** Vercel's [error alerts](https://vercel.com/docs/alerts) need Pro with Observability Plus. [Spend Management](https://vercel.com/docs/spend-management) needs Pro and does not cover AI. On the free plan, write "not available" in the log and look at the logs every week.

## 7. Test security report

1. After the email settings above are live, open the live `/security` page and follow its link to the contact form. The topic must be "Report a security problem".
2. Use your own address and write: "TEST. Please answer. No real problem." This makes one real row in the live database. Note the time.
3. The email alert should arrive within a few minutes. It holds only the topic. If not, look in the spam folder, then in Vercel's logs.
4. Read the message in Neon (table `ContactMessage`), answer it from the team's inbox, and set `handledAt` for that row only.

It worked when the answer arrived within 3 working days. Write both dates in [S4](s4-security-page.md).

## 8. Breach practice (20 minutes)

**Made-up case:** Monday, 09:00. A stranger writes through the contact form: "Your database password is in a public file." The file was public for 3 days. The logs show one unknown connection on Saturday. Change nothing for real.

| Minutes | Answer, with [S2 record 2](s2-gdpr.md) open |
|---|---|
| 0 to 3 | When did we become aware? When do the 72 hours end? Who leads, and who if that person is away? |
| 3 to 8 | Which secrets do we change, where and in what order? What stops working? How do we end all sessions? Which logs do we save, and when do they expire? |
| 8 to 12 | Which data could be read: CVs, chats, answers, people aged 16 and 17? How many people? How would we find out? |
| 12 to 16 | Do we tell the authority, and which one? What do we know, and what do we add later? Do we tell the people affected? Write the first two sentences to them |
| 16 to 20 | What could we not answer? Who fixes each gap, and by when? |

It worked when every question has an answer or a gap with a role and a date. Write the date and the number of gaps in the S9 log, and the details in private notes.
