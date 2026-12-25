import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SimplePage } from "@/components/landing/v4/simple-page";
import { WEBCAM_CHECK_OPEN } from "@/lib/assessment/webcam";

export const metadata: Metadata = pageMeta("How we use AI", "Where OBHASH SkillBridge uses AI and where it does not, how your score is made, what AI gets wrong, and how to report a bad answer.", "/responsible-ai");

// Keep this page true: check it again when a model, a prompt or the scoring changes (docs/compliance/s3-responsible-ai.md).
export default function ResponsibleAi() {
  return (
    <SimplePage eyebrow="Responsible AI" title="How we use AI" intro="Where we use AI, where we do not, and what to do when it gets something wrong." updated="26 December 2026">
      <h2>Where we use AI</h2>
      <ul>
        <li><strong>Reading your CV.</strong> If you agree, AI reads the text of your CV and lists your skills, jobs and education. Our own code then matches the skills to our skill list. You see the skills before you save them, and you can untick or remove the wrong ones.</li>
        <li><strong>The assistant.</strong> AI writes its answers. It can also suggest an action, such as adding a skill. Nothing happens until you approve it.</li>
        <li><strong>Writing your lessons.</strong> AI writes the lessons and practice tasks. It gets the name of the skill, and nothing about you. Every learner gets the same lessons for a skill. They are marked &ldquo;Written by AI, not reviewed yet&rdquo; until a person has read them. We do not let AI write lessons for skills where a mistake could hurt someone.</li>
        <li><strong>Writing quick checks for lessons.</strong> AI writes the short questions at the end of a lesson from the text of that lesson. It gets nothing about you. For questions written in the app, AI then answers them again without seeing the right answers, and we leave out a question it answers differently. Our code compares your answers with the saved right ones. A quick check never changes your scores.</li>
        <li><strong>The practice coach.</strong> AI reads your answer to a practice task and replies with a question, a hint or an explanation. Our own code decides which of these you get. When AI is busy, you get an answer that was prepared in advance, and it is marked.</li>
        <li><strong>Mock interviews.</strong> AI writes the questions for most roles, and gets nothing about you for that. When you answer, AI says which points of a fixed checklist your answer covers, and gives one tip. Our code counts a point only if the words the AI points to are really in your answer, and our code works out the score. This score is practice: it never changes your readiness score. In a voice or video interview, your browser can turn your speech into text, and AI gets only the text you send. Your video stays in your browser tab: nobody at OBHASH sees it. While the camera is on and not recording, a small AI model in your browser counts the faces in view, to help you sit in view. It does not check who you are, your eyes or your expression, and nothing from it is saved or sent to us. Our code counts your pace and filler words. They never change the score.</li>
        <li><strong>CV summaries.</strong> In the CV builder, AI can suggest a summary from your saved facts. Our code refuses a suggestion with a skill or number that is not in those facts. If AI has no usable answer, our code puts the facts into sentences and says so. Your summary changes only when you choose the new one.</li>
        <li><strong>Writing test questions.</strong> AI writes the questions for most roles, and the right answers to the multiple-choice ones. It gets the role and its skills, and nothing about you. AI then answers each multiple-choice question again without seeing the right answer. If it chooses another option, or finds the question unclear, we take the question out and AI writes a new one. If you report a question, AI checks that one again. The test for Junior Data Analyst starts as a fixed set that is not written this way, but a question that fails a check after a report is replaced too.</li>
        <li><strong>Checking your written test answers.</strong> After you submit a test, AI says which points of a fixed list each written answer covers. The list is the same for every learner. Our code counts a point only if the words the AI points to are really in your answer. AI does not see your multiple-choice answers.</li>
        {WEBCAM_CHECK_OPEN && <li><strong>The webcam check in tests.</strong> It is optional, and off unless you turn it on. A small AI model in your browser counts the faces in view, to remind you if you are out of view or not alone. It does not work out who you are, how you feel or where you look. Nothing from it is recorded, saved or sent to us, and it never changes your score. It can be wrong, for example in poor light.</li>}
      </ul>

      <h2>Where we do not use AI</h2>
      <ul>
        <li><strong>Working out scores.</strong> AI never sets a score. Our code adds up the points of your test and works out your readiness score.</li>
        <li><strong>Help during tests that count.</strong> The assistant, the coach, mock interviews and AI summaries are locked from the moment you start until you submit or the time runs out. This also works in another tab or on another device. If a test is paused because a question is still being written, the lock ends after 24 hours.</li>
        <li><strong>Skill gaps.</strong> Fixed rules put these in order and choose the skills on your learning path.</li>
      </ul>
      <p>We cannot see if you use an AI tool outside OBHASH during a test. We count how often you leave the test window or paste text, and show the counts in your uplift report. They do not change your score.</p>

      <h2 id="scoring">How your score is made</h2>
      <p>Your readiness score is 40% skill match and 60% test result.</p>
      <ul>
        <li><strong>Skill match</strong> is how many of the role&rsquo;s skills are on your skill list. More important skills count more.</li>
        <li><strong>Multiple-choice answers</strong> are compared with the saved right answer.</li>
        <li><strong>Written answers</strong> are checked by AI against a fixed list of points. If you cover 2 of 4 points, you get half of the marks. Length, spelling and style do not count. We read the first 6,000 characters. Tests taken before we made this change were scored by length. We score your first test again in the new way when you start or submit the re-assessment, so both are scored the same.</li>
      </ul>
      <p>If AI is busy, your test waits, and you get your score when every written answer is checked. If AI gives us no usable reply for an answer after several tries, we leave that answer out of the score.</p>
      <p>AI can affect your score in three ways. It may miss a skill in your CV or find a wrong one, so check your skill list. It may write a poor question or mark the wrong option as right. If a later check takes a question out before your test is scored, that question does not count. AI may also miss a point in your written answer, or count one that you only half covered.</p>

      <h2>What AI gets wrong</h2>
      <p>AI can sound sure and still be wrong. Please check its answers, above all before you make a decision about a job, a course or money.</p>
      <ul>
        <li>The assistant can give wrong facts, misunderstand you, or give advice that does not fit you.</li>
        <li>A lesson can hold a mistake. Use &ldquo;Report a problem&rdquo; on the lesson. When three learners report the same lesson, we hide it until a person has looked at it.</li>
        <li>A quick check can hold an unclear question or a wrong answer. You can use &ldquo;Report a problem&rdquo; on its lesson.</li>
        <li>The coach can misjudge your answer or give a poor hint.</li>
        <li>CV reading can miss skills, mix up dates or job titles, or find a skill you do not have.</li>
        <li>A CV summary can describe your work in a wrong way. Our checks look for made-up skills, numbers and some big claims, not for every mistake. Read it before you use it.</li>
        <li>Interview feedback can miss a point you covered, or count one that you only half covered. An interview question can fit your role badly.</li>
        <li>A test question can be unclear or have a wrong answer. Our code checks the form of each question, such as four different options, and AI checks the answers to the multiple-choice ones. That check can be wrong too, and when AI is busy you can get a question before it is done. No person reads every question before it is used.</li>
      </ul>
      <p>We have not tested our AI features for unfair treatment of different groups of people.</p>

      <h2>What we send to AI companies</h2>
      <ul>
        <li><strong>For your CV:</strong> its text.</li>
        <li><strong>For a CV summary:</strong> your target role, job titles with dates, education, skills, test scores of 60 or more and the projects you ticked. We take out schools and employers where we can find them.</li>
        <li><strong>For the assistant:</strong> your recent messages and its replies, your target role, skills, scores, progress, education, status and study time. If you added a CV, it also gets your headline, job titles and dates.</li>
        <li><strong>For the coach:</strong> your last few messages in that chat and the practice task.</li>
        <li><strong>For mock interviews:</strong> the text of each answer you send, with its question.</li>
        <li><strong>For tests:</strong> the text of your written answers, with their questions, after you submit.</li>
      </ul>
      <p>Before we send your CV, your messages or your answers, we take out your full name, email addresses, phone and ID numbers, links, and private details with a label, such as &ldquo;Religion: &hellip;&rdquo;, where we can find them. This is not perfect, so some can stay in. A single word of your name stays in most texts, also if your whole name is one word. The <Link href="/privacy">privacy page</Link> explains this.</p>
      <p><strong>AI companies may keep what we send and use it to train their AI.</strong> We have no agreement that stops this. Do not put anything in your CV, a message, an interview answer or a test answer that you want to keep secret. You can use OBHASH without adding a CV, writing to the assistant or the coach, or doing a mock interview. In a test you can leave written answers empty, but they then score zero.</p>
      <p>We also save assistant chats to improve OBHASH, unless you turn this off in <Link href="/settings">Settings</Link>. The <Link href="/privacy">privacy page</Link> has the details.</p>

      <h2>If you may be in danger</h2>
      <p>If a message to the assistant or the coach, or an interview answer, clearly says that you may hurt yourself, or that someone is hurting you, AI does not answer it. You get a fixed text that tells you to call your local emergency number if you are in danger now, and links to <a href="https://findahelpline.com">findahelpline.com</a>, where you can find a free helpline.</p>
      <p>We check written test answers in the same way when you submit. An answer like that is not sent to an AI company and is left out of your score, and you see the same text with the helplines. It stays saved with your test.</p>
      <p>We do not send a message to the assistant or coach, or an interview answer, like that to an AI company or save it. Nobody at OBHASH is told, so nobody will contact you. If you keep chatting, the AI gets a short note that you shared something personal, but not your words.</p>
      <p>This check looks for certain words and can miss some messages. AI answers those. We tell it to be kind and to point you to real help, but we cannot promise that it will. OBHASH is not an emergency service.</p>

      <h2 id="report">Report a bad AI answer</h2>
      <p>Tell us if an AI answer was wrong, harmful or unfair, or if a test question looks wrong. In a test, choose &ldquo;Report this question&rdquo; under the question: AI then checks it again, and no person reads that report. For everything else, use the <Link href="/contact">contact page</Link> and choose &ldquo;Report a problem&rdquo;. You do not need an account.</p>
      <p>Copy the answer or question into your message and say what is wrong with it. We may not be able to find the chat ourselves. Leave out private details. Your report is saved for our team to read.</p>

      <h2 id="score">Question a score</h2>
      <p>If you think a score is wrong, write to us on the <Link href="/contact">contact page</Link> and choose &ldquo;Learner question&rdquo;. Use the email address of your account. Tell us the role, the date of the test and what looks wrong.</p>
      <p>The project owner is responsible for these requests. A person, not AI, looks at the questions and your answers, and judges written answers on quality. They can keep the score, correct it or offer you a new test. We aim to answer within one month and tell you the reason.</p>
    </SimplePage>
  );
}
