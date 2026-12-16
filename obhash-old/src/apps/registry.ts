import type { AppSlug } from "@/core/types";

export interface MicroNicheSpec {
  id: string;
  nicheTitle: string;
  titleEn: string;
  titleBn: string;
  competencySlug: string;
  templateId: string;
  challengeId: string;
  learningObjectiveEn: string;
  assessmentFocusEn: string;
  challengeFocusEn: string;
  evidenceRequirementEn: string;
  mvpScope: "full" | "learner-mvp-institutional-deferred";
}

export interface AppDefinition {
  slug: AppSlug;
  number: string;
  nameEn: string;
  nameBn: string;
  purposeEn: string;
  purposeBn: string;
  niches: {
    title: string;
    microNiches: MicroNicheSpec[];
  }[];
  flagshipJourney: string[];
  guardrailNote: string;
  accentClass: string;
  badgeClass: string;
}

export const OBHASH_APPLICATIONS: AppDefinition[] = [
  {
    slug: "career-readiness",
    number: "01",
    nameEn: "Career Readiness",
    nameBn: "ক্যারিয়ার প্রস্তুতি",
    purposeEn:
      "Develop professional competencies, prepare for interviews and vivas, and demonstrate job readiness with verified evidence.",
    purposeBn:
      "পেশাগত দক্ষতা অর্জন, ইন্টারভিউ ও ভাইভা প্রস্তুতি এবং প্রমাণসহ চাকরির উপযোগিতা প্রদর্শন করুন।",
    niches: [
      {
        title: "University Job-Readiness",
        microNiches: [
          {
            id: "cse-software-job",
            nicheTitle: "University Job-Readiness",
            titleEn: "CSE graduates seeking their first software job",
            titleBn: "প্রথম সফটওয়্যার চাকরির জন্য সিএসই স্নাতক",
            competencySlug: "role-readiness-articulation",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Translate academic CS projects into production trade-offs, debugging evidence, and role readiness.",
            assessmentFocusEn: "Explain one software project, an architectural trade-off, and how you verified correctness.",
            challengeFocusEn: "Walk through a real bug or system failure using STAR + root-cause diagnosis.",
            evidenceRequirementEn: "Independent system trade-off explanation + root-cause case write-up.",
            mvpScope: "full",
          },
          {
            id: "bba-bank-mt",
            nicheTitle: "University Job-Readiness",
            titleEn: "BBA graduates targeting bank and management trainee jobs",
            titleBn: "ব্যাংক ও ম্যানেজমেন্ট ট্রেইনি পদের জন্য বিবিএ স্নাতক",
            competencySlug: "role-readiness-articulation",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Demonstrate analytical business judgment, banking awareness, and structured case communication.",
            assessmentFocusEn: "Connect a business/finance case or internship to Bank MT competencies and measurable outcomes.",
            challengeFocusEn: "Analyze an operational bottleneck or customer-service failure with structured recommendations.",
            evidenceRequirementEn: "Business case rationale + independent STAR response.",
            mvpScope: "full",
          },
          {
            id: "engineering-industry",
            nicheTitle: "University Job-Readiness",
            titleEn: "Engineering graduates entering industry",
            titleBn: "শিল্পক্ষেত্রে প্রবেশে ইচ্ছুক ইঞ্জিনিয়ারিং স্নাতক",
            competencySlug: "role-readiness-articulation",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Bridge university lab theory to industrial safety, constraints, cost, and reliability.",
            assessmentFocusEn: "Describe an engineering design or lab project highlighting constraints, tolerances, and safety.",
            challengeFocusEn: "Diagnose a process or equipment failure scenario and propose corrective controls.",
            evidenceRequirementEn: "Constraint-aware engineering rationale + failure diagnosis.",
            mvpScope: "full",
          },
          {
            id: "job-search-recovery",
            nicheTitle: "University Job-Readiness",
            titleEn: "Job-search rejection and recovery",
            titleBn: "চাকরির প্রত্যাখ্যান কাটিয়ে ওঠা ও পুনরুদ্ধার",
            competencySlug: "role-readiness-articulation",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Diagnose skill/positioning gaps objectively after rejections and rebuild a targeted action plan.",
            assessmentFocusEn: "Audit a recent rejection or interview gap and identify concrete evidence needed to close it.",
            challengeFocusEn: "Reframe a past interview setback into a stronger, evidence-backed response.",
            evidenceRequirementEn: "Objective gap audit + revised readiness demonstration.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "Interviews and Placement",
        microNiches: [
          {
            id: "post-job-placement",
            nicheTitle: "Interviews and Placement",
            titleEn: "Post-job placement",
            titleBn: "চাকরি-পরবর্তী কর্মক্ষেত্র প্রস্তুতি",
            competencySlug: "interview-problem-solving",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Navigate early workplace expectations, stakeholder updates, and independent task execution.",
            assessmentFocusEn: "Demonstrate how you prioritize competing tasks and communicate blockers early.",
            challengeFocusEn: "Simulate a post-placement incident escalation and resolution summary.",
            evidenceRequirementEn: "Structured workplace execution + escalation plan.",
            mvpScope: "full",
          },
          {
            id: "bank-mt-viva",
            nicheTitle: "Interviews and Placement",
            titleEn: "Bank and management trainee viva preparation",
            titleBn: "ব্যাংক ও ম্যানেজমেন্ট ট্রেইনি ভাইভা প্রস্তুতি",
            competencySlug: "interview-problem-solving",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Handle pressure-testing viva questions with composure, conciseness, and balanced economic/ethical reasoning.",
            assessmentFocusEn: "Respond to a multi-part viva scenario defending your reasoning under follow-up constraints.",
            challengeFocusEn: "Practice a structured 2-minute viva answer with clear assumptions.",
            evidenceRequirementEn: "Independent viva response + reflection on weak claims.",
            mvpScope: "full",
          },
          {
            id: "technical-interview-prep",
            nicheTitle: "Interviews and Placement",
            titleEn: "Technical interview preparation",
            titleBn: "টেকনিক্যাল ইন্টারভিউ প্রস্তুতি",
            competencySlug: "interview-problem-solving",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Clarify ambiguous technical problems, reason aloud about complexity/trade-offs, and test edge cases.",
            assessmentFocusEn: "Break down a technical design or algorithm constraint without jumping to code prematurely.",
            challengeFocusEn: "Document root-cause debugging and edge-case verification for a technical scenario.",
            evidenceRequirementEn: "Independent technical problem breakdown + trade-off analysis.",
            mvpScope: "full",
          },
          {
            id: "university-career-offices",
            nicheTitle: "Interviews and Placement",
            titleEn: "University career offices and placement dashboards",
            titleBn: "বিশ্ববিদ্যালয় ক্যারিয়ার অফিস ও প্লেসমেন্ট ড্যাশবোর্ড",
            competencySlug: "role-readiness-articulation",
            templateId: "assess-career-cse-viva",
            challengeId: "ch-career-cse-debug",
            learningObjectiveEn: "Align graduate cohorts with verifiable competency portfolios (institutional dashboard deferred post-MVP).",
            assessmentFocusEn: "Evaluate cohort-level readiness criteria using individual evidence artifacts.",
            challengeFocusEn: "Prepare a standardized readiness artifact suitable for university placement review.",
            evidenceRequirementEn: "Portfolio-ready competency evidence (multi-tenant admin dashboard deferred).",
            mvpScope: "learner-mvp-institutional-deferred",
          },
        ],
      },
    ],
    flagshipJourney: [
      "Career Goal",
      "Competency Assessment",
      "Gap Analysis",
      "Development Pathway",
      "Practical Challenges",
      "Independent Readiness",
      "Career Portfolio",
    ],
    guardrailNote:
      "Focuses on demonstrable project and problem-solving evidence rather than keyword-stuffed resumes.",
    accentClass: "border-sky-800/20 bg-sky-50/40 dark:bg-sky-950/15",
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200",
  },
  {
    slug: "personal-development",
    number: "02",
    nameEn: "Personal Development",
    nameBn: "ব্যক্তিগত বিকাশ",
    purposeEn:
      "Strengthen spoken English, workplace writing, teamwork, ownership, and post-graduation resilience.",
    purposeBn:
      "কথ্য ইংরেজি, কর্মক্ষেত্রের লেখা, দলীয় কাজ, দায়িত্ববোধ এবং স্নাতকোত্তর পরিকল্পনা শক্তিশালী করুন।",
    niches: [
      {
        title: "Communication",
        microNiches: [
          {
            id: "spoken-english-interviews",
            nicheTitle: "Communication",
            titleEn: "Spoken English for interviews",
            titleBn: "ইন্টারভিউয়ের জন্য কথ্য ইংরেজি",
            competencySlug: "structured-communication",
            templateId: "assess-personal-workplace-comm",
            challengeId: "ch-personal-english-pitch",
            learningObjectiveEn: "Speak clearly and naturally in English interviews using structured anchors instead of memorized scripts.",
            assessmentFocusEn: "Respond to an interview communication prompt clearly without defensive phrasing.",
            challengeFocusEn: "Draft a 90-second spoken introduction outline (3 bullet anchors) and anticipate follow-up questions.",
            evidenceRequirementEn: "Structured spoken outline + self-reflection on clarity.",
            mvpScope: "full",
          },
          {
            id: "workplace-writing",
            nicheTitle: "Communication",
            titleEn: "Workplace writing",
            titleBn: "কর্মক্ষেত্রের পেশাদার লেখা",
            competencySlug: "structured-communication",
            templateId: "assess-personal-workplace-comm",
            challengeId: "ch-personal-english-pitch",
            learningObjectiveEn: "Write concise, actionable emails, status updates, and escalations tailored to stakeholders.",
            assessmentFocusEn: "Draft a professional update addressing a missed deadline constructively.",
            challengeFocusEn: "Write a 5-sentence follow-up email with clear ownership and next steps.",
            evidenceRequirementEn: "Actionable workplace writing sample + audience reflection.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "Workplace Soft Skills",
        microNiches: [
          {
            id: "teamwork-ownership-feedback",
            nicheTitle: "Workplace Soft Skills",
            titleEn: "Teamwork, ownership and feedback",
            titleBn: "দলীয় কাজ, দায়িত্ববোধ ও ফিডব্যাক",
            competencySlug: "feedback-resilience",
            templateId: "assess-personal-workplace-comm",
            challengeId: "ch-personal-english-pitch",
            learningObjectiveEn: "Practice accountability in teams, deliver constructive feedback, and act on critique without defensiveness.",
            assessmentFocusEn: "Address a teammate's missed commitment while preserving trust and project momentum.",
            challengeFocusEn: "Formulate a feedback conversation plan and reflect on personal blind spots.",
            evidenceRequirementEn: "Feedback scenario response + ownership reflection.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "Self-Awareness and Resilience",
        microNiches: [
          {
            id: "final-year-goal-setting",
            nicheTitle: "Self-Awareness and Resilience",
            titleEn: "Final-year goal setting and post-graduation planning",
            titleBn: "চূড়ান্ত বর্ষের লক্ষ্য নির্ধারণ ও স্নাতকোত্তর পরিকল্পনা",
            competencySlug: "feedback-resilience",
            templateId: "assess-personal-workplace-comm",
            challengeId: "ch-personal-english-pitch",
            learningObjectiveEn: "Set realistic, evidence-backed 90-day post-graduation milestones and adapt through setbacks.",
            assessmentFocusEn: "Articulate personal priorities, constraints, and concrete accountability checkpoints.",
            challengeFocusEn: "Build a 90-day transition plan and identify your riskiest assumption.",
            evidenceRequirementEn: "Personal goal plan + resilience reflection (no psychological diagnosis).",
            mvpScope: "full",
          },
        ],
      },
    ],
    flagshipJourney: [
      "Self-Assessment",
      "Development Priorities",
      "Goal Setting",
      "Practice",
      "Reflection",
      "Progress Evaluation",
    ],
    guardrailNote:
      "Your reflections are private. OBHASH never issues psychological diagnoses or treats AI personality guesses as facts.",
    accentClass: "border-orange-800/20 bg-orange-50/40 dark:bg-orange-950/15",
    badgeClass: "bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200",
  },
  {
    slug: "critical-thinking",
    number: "03",
    nameEn: "Critical Thinking",
    nameBn: "সমালোচনামূলক চিন্তা",
    purposeEn:
      "Reason independently, evaluate evidence, spot bias and misinformation, and build AI & media literacy.",
    purposeBn:
      "স্বাধীনভাবে যুক্তি বিশ্লেষণ, প্রমাণ যাচাই, বিভ্রান্তি শনাক্ত এবং এআই ও তথ্য সাক্ষরতা গড়ে তুলুন।",
    niches: [
      {
        title: "Exam Reasoning",
        microNiches: [
          {
            id: "bcs-preliminary-reasoning",
            nicheTitle: "Exam Reasoning",
            titleEn: "BCS preliminary reasoning and mental ability",
            titleBn: "বিসিএস প্রিলিমিনারি যুক্তি ও মানসিক দক্ষতা",
            competencySlug: "argument-evidence-evaluation",
            templateId: "assess-critical-bcs-ielts",
            challengeId: "ch-critical-misinfo-audit",
            learningObjectiveEn: "Identify hidden assumptions, logical fallacies, and valid deductions under exam constraints.",
            assessmentFocusEn: "Analyze claims, separate premises from conclusions, and justify your reasoning step-by-step.",
            challengeFocusEn: "Audit a misleading claim and verify supporting evidence systematically.",
            evidenceRequirementEn: "Independent multi-step reasoning trace.",
            mvpScope: "full",
          },
          {
            id: "ielts-writing-arguments",
            nicheTitle: "Exam Reasoning",
            titleEn: "IELTS writing arguments and structured reasoning",
            titleBn: "আইইএলটিএস রাইটিং যুক্তি ও কাঠামোগত বিশ্লেষণ",
            competencySlug: "argument-evidence-evaluation",
            templateId: "assess-critical-bcs-ielts",
            challengeId: "ch-critical-misinfo-audit",
            learningObjectiveEn: "Construct balanced, well-evidenced arguments with clear counter-arguments and nuanced conclusions.",
            assessmentFocusEn: "Evaluate both sides of a policy claim and support your thesis with concrete evidence.",
            challengeFocusEn: "Critique weak evidence in a sample essay and rewrite with verified reasoning.",
            evidenceRequirementEn: "Balanced argument + counter-argument evaluation.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "AI and Media Literacy",
        microNiches: [
          {
            id: "ai-literacy-teachers",
            nicheTitle: "AI and Media Literacy",
            titleEn: "AI literacy for teachers",
            titleBn: "শিক্ষকদের জন্য এআই সাক্ষরতা",
            competencySlug: "ai-media-literacy",
            templateId: "assess-critical-bcs-ielts",
            challengeId: "ch-critical-misinfo-audit",
            learningObjectiveEn: "Detect AI hallucinations, design AI-resilient assignments, and teach students responsible verification.",
            assessmentFocusEn: "Evaluate the pedagogical risks and benefits of AI-graded or AI-assisted coursework.",
            challengeFocusEn: "Audit unverified AI-generated statistics and define classroom verification rules.",
            evidenceRequirementEn: "AI verification protocol + critical reflection.",
            mvpScope: "full",
          },
        ],
      },
    ],
    flagshipJourney: [
      "Reasoning Challenge",
      "Analysis",
      "Evidence Evaluation",
      "Argument / Solution",
      "Rubric Feedback",
      "Independent Demonstration",
    ],
    guardrailNote:
      "Supports multiple valid reasoning paths—your argument quality and evidence matter, not just a single final answer.",
    accentClass: "border-slate-700/20 bg-slate-100/60 dark:bg-slate-900/30",
    badgeClass: "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-200",
  },
  {
    slug: "lifelong-learning",
    number: "04",
    nameEn: "Lifelong Learning",
    nameBn: "আজীবন শিক্ষা",
    purposeEn:
      "Become an effective independent learner who acquires, retains, and applies knowledge across exams and career transitions.",
    purposeBn:
      "পরীক্ষা ও ক্যারিয়ার পরিবর্তনের জন্য স্বাধীনভাবে জ্ঞান অর্জন, ধরে রাখা এবং বাস্তবে প্রয়োগের দক্ষতা বাড়ান।",
    niches: [
      {
        title: "Study Skills",
        microNiches: [
          {
            id: "university-exam-planning",
            nicheTitle: "Study Skills",
            titleEn: "University exam planning",
            titleBn: "বিশ্ববিদ্যালয় পরীক্ষার পরিকল্পনা",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Replace passive cramming with spaced retrieval schedules and self-testing.",
            assessmentFocusEn: "Design a 14-day active-recall study plan for a demanding university course.",
            challengeFocusEn: "Teach back a core exam concept in plain language without notes.",
            evidenceRequirementEn: "Active-recall plan + independent teach-back check.",
            mvpScope: "full",
          },
          {
            id: "admission-test-prep",
            nicheTitle: "Study Skills",
            titleEn: "Admission test preparation",
            titleBn: "ভর্তি পরীক্ষার প্রস্তুতি",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Diagnose weak topics rapidly and build error-log feedback loops for admission exams.",
            assessmentFocusEn: "Outline how you will test retention and fix recurring mistakes without passive reading.",
            challengeFocusEn: "Explain a tricky admission concept and identify a common failure trap.",
            evidenceRequirementEn: "Error-loop study strategy + independent retention check.",
            mvpScope: "full",
          },
          {
            id: "thesis-research-skills",
            nicheTitle: "Study Skills",
            titleEn: "Thesis and research skills",
            titleBn: "থিসিস ও গবেষণা দক্ষতা",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Synthesize primary literature, formulate testable research questions, and verify citations.",
            assessmentFocusEn: "Structure a 14-day literature synthesis plan with clear verification criteria.",
            challengeFocusEn: "Summarize a complex methodology in plain terms and note its limitations.",
            evidenceRequirementEn: "Research synthesis plan + methodology teach-back.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "Corporate Upskilling",
        microNiches: [
          {
            id: "ai-tools-office-staff",
            nicheTitle: "Corporate Upskilling",
            titleEn: "AI tools for office staff and safe workplace AI use",
            titleBn: "অফিস কর্মীদের জন্য নিরাপদ এআই টুল ব্যবহার",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Use workplace AI tools productively while protecting confidential data and verifying outputs.",
            assessmentFocusEn: "Describe how to adopt an AI workflow safely without leaking sensitive company data.",
            challengeFocusEn: "Explain safe vs unsafe AI prompts for office tasks in plain language.",
            evidenceRequirementEn: "Safe AI workflow plan + verification reflection.",
            mvpScope: "full",
          },
          {
            id: "fresh-hire-90-day",
            nicheTitle: "Corporate Upskilling",
            titleEn: "Fresh-hire onboarding and first-90-day skill development",
            titleBn: "নতুন কর্মীদের প্রথম ৯০ দিনের দক্ষতা উন্নয়ন",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Accelerate domain ramp-up in the first 90 days through structured questions and applied practice.",
            assessmentFocusEn: "Map out a 14-day skill ramp-up and practical application milestone for a new role.",
            challengeFocusEn: "Teach back a core business/technical process from your onboarding domain.",
            evidenceRequirementEn: "Onboarding learning plan + applied teach-back.",
            mvpScope: "full",
          },
        ],
      },
      {
        title: "Reskilling",
        microNiches: [
          {
            id: "mid-career-data-ai",
            nicheTitle: "Reskilling",
            titleEn: "Mid-career transitions into data and AI",
            titleBn: "ডেটা ও এআই-তে মিড-ক্যারিয়ার রূপান্তর",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Leverage existing domain expertise while building verifiable data literacy and analytical habits.",
            assessmentFocusEn: "Plan a focused 14-day data/AI skill sprint with a real domain application.",
            challengeFocusEn: "Explain an analytical concept (e.g., data quality or bias) using your prior industry context.",
            evidenceRequirementEn: "Domain-bridged learning sprint + independent explanation.",
            mvpScope: "full",
          },
          {
            id: "women-returning-work",
            nicheTitle: "Reskilling",
            titleEn: "Women returning to work",
            titleBn: "কর্মক্ষেত্রে ফিরে আসা নারীদের দক্ষতা নবায়ন",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Rebuild confidence, update modern digital/workplace workflows, and demonstrate current readiness.",
            assessmentFocusEn: "Design a realistic, flexible 14-day upskilling plan tied to a tangible work sample.",
            challengeFocusEn: "Articulate a modern workflow or concept clearly without relying on jargon.",
            evidenceRequirementEn: "Flexible reskilling pathway + demonstrated work artifact.",
            mvpScope: "full",
          },
          {
            id: "automation-reskilling",
            nicheTitle: "Reskilling",
            titleEn: "Reskilling for roles at risk from automation",
            titleBn: "অটোমেশন ঝুঁকিপূর্ণ পেশার জন্য রিস্কিলিং",
            competencySlug: "self-directed-learning",
            templateId: "assess-learning-retention-plan",
            challengeId: "ch-learning-feynman-check",
            learningObjectiveEn: "Shift from routine execution toward higher-judgment, human-centered problem solving.",
            assessmentFocusEn: "Identify which parts of your role are automatable and design a 14-day plan for human-judgment skills.",
            challengeFocusEn: "Demonstrate judgment on an edge case where automated tools fail.",
            evidenceRequirementEn: "Transition skill plan + edge-case judgment demonstration.",
            mvpScope: "full",
          },
        ],
      },
    ],
    flagshipJourney: [
      "Learning Goal",
      "Knowledge Assessment",
      "Learning Pathway",
      "Practice",
      "Application",
      "Retention Check",
      "Independent Demonstration",
    ],
    guardrailNote:
      "OBHASH never equates passive reading or video completion with real learning—active recall and application are required.",
    accentClass: "border-teal-800/20 bg-teal-50/40 dark:bg-teal-950/15",
    badgeClass: "bg-teal-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200",
  },
  {
    slug: "creative-development",
    number: "05",
    nameEn: "Creative Development",
    nameBn: "সৃজনশীল বিকাশ",
    purposeEn:
      "Discover real problems, explore original alternatives, prototype concepts, and iterate into tangible outcomes.",
    purposeBn:
      "বাস্তব সমস্যা চিহ্নিত করুন, মৌলিক বিকল্প ভাবুন, প্রোটোটাইপ তৈরি করুন এবং পরীক্ষার মাধ্যমে উন্নত করুন।",
    niches: [
      {
        title: "Creative Problem-Solving",
        microNiches: [
          {
            id: "student-entrepreneur-prototypes",
            nicheTitle: "Creative Problem-Solving",
            titleEn: "Student entrepreneurs developing ideas into their first prototypes",
            titleBn: "শিক্ষার্থী উদ্যোক্তাদের ধারণা থেকে প্রথম প্রোটোটাইপ নির্মাণ",
            competencySlug: "creative-concept-prototyping",
            templateId: "assess-creative-prototype-frame",
            challengeId: "ch-creative-mvp-sketch",
            learningObjectiveEn: "Frame local problems, diverge across multiple concepts, build low-cost prototypes, and attribute human vs AI ideation.",
            assessmentFocusEn: "Discover a local friction, propose two distinct concepts, and design a 48-hour validation test.",
            challengeFocusEn: "Define your riskiest assumption, build a no-code/offline prototype test, and document original authorship.",
            evidenceRequirementEn: "Prototype test plan + independent authorship reflection.",
            mvpScope: "full",
          },
        ],
      },
    ],
    flagshipJourney: [
      "Problem Discovery",
      "Idea Exploration",
      "Concept Development",
      "Prototype",
      "Testing",
      "Iteration",
      "Portfolio",
    ],
    guardrailNote:
      "Encourages original human authorship and explicitly separates AI-assisted ideation from independent creative work.",
    accentClass: "border-amber-800/20 bg-amber-50/40 dark:bg-amber-950/15",
    badgeClass: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200",
  },
];

export function getApplicationBySlug(slug: string): AppDefinition | undefined {
  return OBHASH_APPLICATIONS.find((app) => app.slug === slug);
}

export function getAllMicroNiches(): MicroNicheSpec[] {
  return OBHASH_APPLICATIONS.flatMap((app) =>
    app.niches.flatMap((n) => n.microNiches)
  );
}

export function getMicroNicheById(
  appSlug: string,
  microNicheId?: string
): MicroNicheSpec | undefined {
  const app = getApplicationBySlug(appSlug);
  if (!app) return undefined;
  const all = app.niches.flatMap((n) => n.microNiches);
  if (!microNicheId) return all[0];
  return all.find((m) => m.id === microNicheId) ?? all[0];
}
