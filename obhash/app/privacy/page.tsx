import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";
import { SHARING_OPEN } from "@/lib/uplift/shared";

export const metadata: Metadata = pageMeta("Privacy", "What OBHASH SkillBridge collects, why, who can see your results, your rights, and how to download or delete your data.", "/privacy");

export default function Privacy() {
  return (
    <SimplePage eyebrow="Privacy" title="Your data stays yours" intro="What we collect, why we need it, and who can see it. Written in plain words." updated="24 December 2026">
      <h2>Who runs OBHASH</h2>
      <p>Team PastForward runs OBHASH and is responsible for your data. You can reach us on the <Link href="/contact">contact page</Link>.</p>
      <h2>Minimum age</h2>
      <p>You must be 16 or older to use OBHASH. We ask you to confirm this once. You cannot save a profile, start a test, add a CV, or use the assistant, the coach or mock interviews until you do. We do not check your age in any other way. If you are under 16 and gave us data, tell us on the contact page and we will delete it.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email and profile photo from Google, so you can sign in. The sign-in service can also record your internet (IP) address and browser type.</li>
        <li>Your profile: name, education, current status, weekly study time, language and target role.</li>
        <li>What we read from your CV: work history, education, certifications, languages and skills. If you upload a file, we keep the file itself only if you tick &ldquo;Also keep my file&rdquo;. We no longer read your location. If we saved it before, you can remove it on your <Link href="/profile">profile page</Link>.</li>
        <li>Your skills, and the lines from your CV that show them.</li>
        <li>Your test answers, scores and test times.</li>
        <li>Your mock interview scores and dates, but not your answers.</li>
        <li>Integrity signals during tests that count: how many times you left the test window or pasted text. We do not use your webcam in tests. Older results can still hold a note that says so.</li>
        <li>Dates we need as a record: when you agreed that we may read your CV and which text you agreed to, when you took that back, when you said you are 16 or older, and when you closed your account.</li>
        <li>Your work samples, if you add them to your portfolio: a title, what you did, skills, a date and a link. We do not open or check the link.</li>
        <li>Your learning progress: which lessons you finished and when, when you passed their quick checks, how long you had each lesson open, what you wrote about them, and which lessons you reported. This is saved to your account.</li>
        <li>Which test questions you reported and when, and for which roles you were the first to ask for a test and when.</li>
        <li>How much help you used from the coach: for each practice task, the highest kind of help, how many answers you tried and how many messages you sent on the last day you used it. We do not save what you write to the coach, or its replies.</li>
        <li>Your settings. These stay in your browser, except your choice about saving assistant chats, which is saved to your account.</li>
        <li>Your study reminders, if you turn them on: the days, time and time zone, and for each browser an address and keys that let us send it notifications.</li>
        <li>What you write to the assistant, and its replies. We save your newest message and the reply, unless you turn this off in <Link href="/settings">Settings</Link>.</li>
        <li>Basic facts about each request to an AI model: which feature and AI model were used, the date, how long it took, how much text it handled (a count, not the words), and whether it worked. If you have a saved profile and saving chats is on, your account ID is saved with them.</li>
        <li>Your name, email, topic and message, if you use the contact form.</li>
        <li>Page visit statistics, such as the page, the site you came from, your rough location, and your browser and device type.</li>
      </ul>
      <p>Your CV can hold private details that we do not need, such as your health, religion or union membership. Please take them out before you add it.</p>
      <h2>Why we use it</h2>
      <p>The law asks us to have a reason for each use of your data. These are ours:</p>
      <ul>
        <li><strong>To give you the service you asked for.</strong> We use your sign-in details, profile, target role, skills, test answers and scores to run your account, find your skill gaps, build your learning path and work out your readiness score. If you turn on study reminders, we use your reminder settings, target role and which tests you have finished to send them. We use your messages to answer you in the assistant and the coach, your interview answers to give you feedback, and your written test answers to score them. We save your lesson progress and work samples so that you can come back to them.</li>
        <li><strong>Because you agreed.</strong> We read your CV, and save what we find in it, only if you agree. Our server checks its own record of this before it reads or stores a CV. Keeping your original file is a separate choice: the box is not ticked for you, and reading works without it. Before we added that box, we kept every uploaded file that we could read. If we change our text and need your agreement again, we ask you. You can take this back at any time with &ldquo;Delete CV data&rdquo; on your <Link href="/profile">profile page</Link>. To delete only the file, use &ldquo;Delete file&rdquo; there. What we did before that stays lawful.</li>
        <li><strong>Because we have a fair reason (&ldquo;legitimate interest&rdquo;).</strong> We count window changes and pastes to keep tests fair. We use contact messages to answer you. We use visit statistics to improve the site. We check for bots and limit very frequent requests to protect the site. We count the roles you start new tests for, so that everyone gets a share of the AI. We use your question reports to have AI check those questions again. The AI does not learn who reported them. We keep the dates listed above to show what you chose. We save assistant chats to find wrong or unhelpful answers and make OBHASH better. We save the basic facts about AI requests to see what fails, what is slow and how much AI we use. You can say no to these uses: see &ldquo;Assistant chats and AI records&rdquo; below.</li>
      </ul>
      <p>You need to give us your profile details to use OBHASH. You do not need to add a CV: you can add your skills yourself. We do not sell your data. We do not train AI models ourselves, but the AI companies that receive your text might. Please read &ldquo;Services that handle your data&rdquo; below.</p>
      <h2>Assistant chats and AI records</h2>
      <p><strong>Chats.</strong> We save your newest message and the assistant&rsquo;s reply each time you write to it. This is on when you start. We have not asked for your permission: our reason is the legitimate interest above. That is why the assistant always tells you if chats are saved, and why you can turn it off. If you have no saved profile, your chats are not saved.</p>
      <p>Before we save a chat, we remove your name, email addresses, phone and ID numbers, links, and private details with a label, such as &ldquo;Religion: &hellip;&rdquo;, where we can find them. This is not perfect. Another spelling of your name, other people&rsquo;s names, or private details in a normal sentence can stay in. A reply can also repeat details from your CV summary, such as a job title.</p>
      <p>A saved chat first waits in our database. About once a day we move it to Google BigQuery, a data service of Google Cloud, in Singapore. It stays there for up to 60 days. We store it there without your account ID, but with a request number that we can match to your account.</p>
      <p><strong>Messages about being in danger.</strong> If a message clearly says that you may hurt yourself, or that someone is hurting you, the assistant or the coach answers with a fixed text and a link to helplines. We do not send that message to an AI company, save it or tell anyone. If you keep chatting, the AI company gets a short note that you shared something personal and got helpline details, together with our fixed reply, but not your words. This check looks for certain words, so it can miss some messages. Those are handled like any other chat.</p>
      <p><strong>Basic facts.</strong> We save these for every AI request, also when chats are off. They never hold what you wrote or what the AI answered. When chats are off, we save them without your account ID. They stay in our database. Our limit is 12 months, but nothing is deleted automatically yet.</p>
      <p><strong>Your CV.</strong> When you give us your CV to read, we never save its text, or the AI&rsquo;s answer about it, in these records. But if you paste parts of your CV into a message to the assistant, they are saved like any other chat.</p>
      <p><strong>How to stop it.</strong> Turn off &ldquo;Save my assistant chats to improve OBHASH&rdquo; in <Link href="/settings">Settings</Link>. We stop saving chats at once and erase the ones we saved. Erasing them from BigQuery can take a day or more. We also take your account ID out of the basic facts we already have, and save new ones without it. The facts themselves stay, and we still count new requests. If you turn it on again, chats that we are erasing do not come back, and new facts are linked to your account again. If you have a question about the basic facts, or object to them, tell us on the <Link href="/contact">contact page</Link>.</p>
      <h2>How your score is made</h2>
      <p>A computer works out your score. Your readiness score is 40% skill match and 60% test result. Multiple-choice answers are checked against the right answer. For written answers, AI says which points of a fixed list you covered, after you submit. Our code checks this against your own words and adds up the points: AI never sets the score. We save which points were covered. See <Link href="/responsible-ai">how we use AI</Link>.</p>
      <p>When you submit the re-assessment, we save an uplift report with the scores, dates, tab switches and pastes from your two tests, and your skill match on that day. It does not change later.</p>
      <p>Leaving the window or pasting never fails you automatically. If you think a score is wrong, tell us on the <Link href="/contact">contact page</Link> and a person will look at it.</p>
      <h2>Where we keep it</h2>
      <p>Your profile, the details from your CV, your skills, and your test answers, scores, integrity signals, uplift reports, question reports, mock interview scores, lesson progress, coach use, work samples and study reminders are saved to your account in our database. The database is in Singapore. A CV file that you asked us to keep is in private storage. They are there when you sign in on another device. Saved assistant chats move from the database to Google Cloud, also in Singapore.</p>
      <p>Your settings are kept only in the browser you use, except your choice about saving assistant chats. Video mock interview recordings stay in the open browser tab. They are never uploaded to us, and they are gone when you reload or leave the page, unless you download them.</p>
      <p>For a mock interview, we save the role, the questions you got, which points your answers covered, your score and the dates. For an answer you speak in the voice or video interview, if your browser turns it into text, we also save how long you spoke, how many words you said and how many were filler words such as &ldquo;um&rdquo;. We do not save your answers, or the AI&rsquo;s feedback about them. If a message in an answer clearly says that you may hurt yourself, or that someone is hurting you, we treat it as we do in the assistant: a fixed reply, and nothing is sent to an AI company.</p>
      <p>Some of the services below may handle your data in other countries. Privacy laws there can be different from the laws where you live.</p>
      <h2>Services that handle your data</h2>
      <ul>
        <li><strong>Neon</strong> runs our database and sign-in. <strong>Google</strong> confirms who you are when you sign in, and Google Cloud stores saved assistant chats for us in Singapore.</li>
        <li><strong>Vercel</strong> hosts the site, stores CV files, collects visit statistics, checks for bots when you use the contact form, and passes AI requests to the companies that run the AI models.</li>
        <li><strong>AI companies, for your CV,</strong> receive the text of your CV when you ask us to read it. We first remove these where we can find them: your full name, email addresses, phone and ID numbers, links, and private details with a label, such as &ldquo;Religion: &hellip;&rdquo;, &ldquo;Date of birth: &hellip;&rdquo;, your address, your parents&rsquo; names or your blood group. We look for the name you sign in with and the name on your profile. A short line near the top that holds part of your name goes too. This is not perfect: nicknames, other people&rsquo;s names, the second line of an address and private details without a label can stay in. The rest of the text is sent.</li>
        <li><strong>AI companies, for the assistant,</strong> receive your recent messages, your target role, skills, scores, education, status, study time and progress. If you added a CV, they also receive a short summary of it, with your headline, job titles, dates and skills. We do not add your name or your list of employers. We remove the same details from your messages and from the CV summary before we send them. In messages we take out only your full name, so your first name alone can stay in. A private detail in a normal sentence, such as &ldquo;I have diabetes&rdquo;, stays in too. They can also see an employer if it is in your CV headline or in a message.</li>
        <li><strong>AI companies, for the coach,</strong> receive your last few messages in that chat, with the practice task. We first remove your full name, email addresses, phone and ID numbers, links, and private details with a label, where we can find them.</li>
        <li><strong>AI companies, for mock interviews,</strong> receive the text of each answer you send, with its question. They do not receive your voice or video from us. We first remove your full name, email addresses, phone and ID numbers, links, and private details with a label, where we can find them.</li>
        <li><strong>AI companies, for tests,</strong> receive the text of your written answers, with their questions, after you submit a test. When you take the re-assessment, this can include the answers of an older first test, so that both are scored in the same way. They do not receive your multiple-choice answers or your score. We first remove your full name, email addresses, phone and ID numbers, links, and private details with a label, where we can find them. An answer that clearly says that you may hurt yourself, or that someone is hurting you, is not sent.</li>
        <li><strong>AI companies, for the CV builder,</strong> receive some of your saved facts when you ask for a new summary: your target role, job titles with dates, education, skills, test scores of 60 or more, and the titles and texts of the projects you ticked. We leave out your contact details, and take out your name, schools, employers, email addresses, phone and ID numbers and links where we can find them. The contact details you type in the CV builder stay in the open page: we do not save them. We do not save the summary either.</li>
        <li><strong>Your browser&rsquo;s notification service</strong> delivers study reminders if you turn them on. It belongs to the maker of your browser, such as Google, Apple, Mozilla or Microsoft. The text is encrypted, so they cannot read it, but they can see when we send one.</li>
        <li><strong>Your browser&rsquo;s speech service</strong> turns your voice into text if you speak your interview answers. Some browsers send the audio to their maker to do this. The voice and video interviews ask you first, unless your browser does it on your device. In a video interview you can say no and still record.</li>
      </ul>
      <p><strong>AI companies may keep what we send them and use it to train their AI.</strong> We tested this on 23 December 2026. Vercel has no agreement with the companies behind our AI models that they will not train on it. We also do not know how long they keep it. We have not solved this yet.</p>
      <p>So do not put anything in your CV or in a message to the assistant or the coach, or in an interview answer, that you want to keep secret. You can use OBHASH without adding a CV, writing to the assistant or the coach, or doing a mock interview.</p>
      <h2>Who can see your results</h2>
      <p>Other learners and employers cannot see your results. {SHARING_OPEN ? "Employers can see a result only if you share it with them, as explained below." : "Sharing a result by link is not open yet, so no result page is public."} People on our team who run the database can see saved data when they need to fix a problem or answer you. They can also read saved assistant chats to improve OBHASH.</p>
      <h3>{SHARING_OPEN ? "If you share a result" : "How sharing will work when it opens"}</h3>
      <p>Sharing is off until you turn it on in your <Link href="/uplift">uplift report</Link>. You then get a private link, and anyone who has it can open the page without signing in. The page shows your test score before and after, your scores by skill, the role, the dates of both tests, and how often the browser reported that you left the window or pasted. You choose if it shows your first name and initial, or no name. It does not show your email, CV, answers or readiness score. We ask search engines not to list it, and we do not count visits to it.</p>
      <p>You can turn sharing off at any time. The link then stops working for good, and turning it on again makes a new one. Closing your account hides the page until you reopen the account. Deleting your data removes it. We cannot take back a screenshot, PDF or copy that someone already saved.</p>
      <h2>Download your data</h2>
      <p>In <Link href="/settings">Settings</Link> you can download one file with your sign-in details, saved profile, skills, test results, test sessions, question reports, the roles you started tests for, uplift reports, mock interview scores, lesson progress and reflections, coach use, work samples, study reminders, and what your browser keeps for OBHASH. For finished tests, it shows the questions and your answers in words. It also lists every CV file we store for you, and has contact messages sent from your sign-in email, if that email is confirmed. It has the basic facts about AI requests that are linked to your account, and assistant chats that are still waiting in our database. If you saved a CV file, you can download it with a separate button.</p>
      <p>The file does not have assistant chats that we already moved to Google BigQuery, the chat in your open browser tab, the keys for sending reminders, or sign-in records such as your IP address. To get a copy of what we hold, ask us on the <Link href="/contact">contact page</Link>.</p>
      <h2>Delete your data</h2>
      <ul>
        <li><strong>Delete file</strong> on your <Link href="/profile">profile page</Link> deletes only the CV file you asked us to keep.</li>
        <li><strong>Delete CV data</strong> on your <Link href="/profile">profile page</Link> deletes your CV files and what we read from them. It also takes back your permission for us to read your CV. Your skills stay, but the lines from your CV are removed and the skills show as &ldquo;Added by you&rdquo;.</li>
        <li><strong>Delete my CV and data</strong> in Settings deletes your profile, CV, skills, test answers, scores, question reports, uplift reports, mock interviews, lesson progress, coach use, work samples and study reminders from your account, and the copy in this browser. It also erases your saved assistant chats and takes your account ID out of the basic facts about AI requests. We keep those facts without it.</li>
        <li><strong>Turning off study reminders</strong> on the <Link href="/reminders">reminders page</Link> deletes your reminder settings and the browser addresses.</li>
        <li><strong>Turning off saved chats</strong> in Settings erases your saved assistant chats and takes your account ID out of the basic facts about AI requests. It deletes nothing else.</li>
      </ul>
      <p>Erasing chats from Google BigQuery can take a day or more. After that, or after the 60 days, Google keeps a recoverable copy for up to 14 more days. If you delete your data and later make a new profile, saving chats is on again until you turn it off.</p>
      <p>If OBHASH is open on another device, reload it there after you delete, so that it shows your latest data.</p>
      <p>If you ask us to keep your CV file and leave before you save, we may still store the file. &ldquo;Delete my CV and data&rdquo; removes it too.</p>
      <p>You cannot delete these in the app yet: your sign-in account (name, email and photo) and messages you sent us. Ask us on the <Link href="/contact">contact page</Link> and we will do it by hand.</p>
      <h2>Close your account</h2>
      <p>Closing your account does not delete your data. We sign you out and stop using your saved data, but we still store it. We send no study reminders while it is closed. Assistant chats that still wait in our database are not moved to BigQuery while your account is closed, and we delete them after 60 days. Your settings are cleared from the browser you use. You can sign in again to reopen your account, download your data or delete it.</p>
      <h2>How long we keep it</h2>
      <p>We keep your data until you delete it or ask us to, except saved assistant chats: BigQuery deletes those within 60 days after we move them there. We plan three other time limits: 24 months for accounts nobody uses, 12 months for contact messages, and 12 months for the basic facts about AI requests. These limits are not automatic yet, so nothing is deleted when the time is up.</p>
      <h2>Cookies and browser storage</h2>
      <ul>
        <li><strong>Sign-in cookies</strong> keep you signed in. You cannot sign in without them.</li>
        <li><strong>A CV consent cookie</strong> (<code>obhash-cv-consent</code>) is set if you agree that we may read your CV before you have a saved profile. It holds the date and which text you agreed to, with a signature so that nobody can change it. Our server uses it to check that you agreed, and copies it when your profile is first saved. It is then removed. If you do not finish signing up, it ends after 24 hours.</li>
        <li><strong>Browser storage</strong> keeps a copy of your profile, CV details, skills and results, and your settings. Signing out, closing your account or deleting your data clears it.</li>
        <li><strong>Storage for one tab</strong> keeps your assistant chat, your unfinished sign-up answers, and the window and paste counts of an open test. Closing the tab normally clears it. Signing out, closing your account or deleting your data also clears the chat.</li>
        <li><strong>The bot check</strong> on the contact form may use its own cookies.</li>
        <li><strong>Visit statistics</strong> use Vercel Web Analytics. Vercel says it does not use third-party cookies for this.</li>
      </ul>
      <p>We have no advertising cookies.</p>
      <h2>Your rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>give you a copy of your data, or give it to you in a file you can use elsewhere</li>
        <li>correct data that is wrong</li>
        <li>delete your data</li>
        <li>stop or limit a use of your data, above all where our reason is a legitimate interest</li>
        <li>have a person look at your score</li>
      </ul>
      <p>You can change your profile and skills in the app, and remove wrong details that we read from your CV. For anything else, use the <Link href="/contact">contact page</Link>. We aim to answer within one month. We may ask you to show that the account is yours. You can also complain to a data protection authority.</p>
      <h2>Questions</h2>
      <p>Send us your question on the <Link href="/contact">contact page</Link>. Your message is saved in our database for our team to read, and we use it only to answer you.</p>
    </SimplePage>
  );
}
