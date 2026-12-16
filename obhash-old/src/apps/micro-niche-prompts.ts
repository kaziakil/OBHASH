export interface MicroNichePromptPack {
  assessmentPromptEn: string;
  assessmentPromptBn: string;
  evaluationCriteriaEn: [string, string, string];
  evaluationCriteriaBn: [string, string, string];
  learningGuidanceEn: string;
  learningGuidanceBn: string;
  challengeScenarioEn: string;
  challengeScenarioBn: string;
  challengeDeliverableEn: string;
  challengeDeliverableBn: string;
  challengeReflectionEn: string;
  challengeReflectionBn: string;
}

export const MICRO_NICHE_PROMPTS: Record<string, MicroNichePromptPack> = {
  // App 1: Career Readiness (8)
  "cse-software-job": {
    assessmentPromptEn:
      "Describe one software project you built (academic or personal). Explain a concrete technical trade-off you made (e.g., database indexing vs. write speed, caching, or API validation) and how you verified it worked.",
    assessmentPromptBn:
      "আপনার তৈরি একটি সফটওয়্যার প্রজেক্ট (একাডেমিক বা ব্যক্তিগত) বর্ণনা করুন। সেখানে নেওয়া একটি টেকনিক্যাল ট্রেড-অফ (যেমন: ডেটাবেস ইনডেক্সিং বনাম রাইট স্পিড, ক্যাশিং বা এপিআই ভ্যালিডেশন) এবং কীভাবে সেটি যাচাই করেছেন তা লিখুন।",
    evaluationCriteriaEn: [
      "Clarity of technical trade-off and constraints",
      "Concrete verification or testing evidence",
      "Clear ownership of your individual contribution",
    ],
    evaluationCriteriaBn: [
      "টেকনিক্যাল ট্রেড-অফ ও সীমাবদ্ধতার স্পষ্ট ব্যাখ্যা",
      "সঠিকতা যাচাই বা টেস্টিংয়ের বাস্তব প্রমাণ",
      "নিজের একক অবদানের স্পষ্ট উল্লেখ",
    ],
    learningGuidanceEn: "Avoid listing frameworks; focus on why you chose one approach over another and how you tested edge cases.",
    learningGuidanceBn: "শুধু ফ্রেমওয়ার্কের নাম না লিখে কেন একটি সমাধান বেছে নিয়েছেন এবং কীভাবে এজ-কেস পরীক্ষা করেছেন তা ব্যাখ্যা করুন।",
    challengeScenarioEn:
      "During a junior software engineer interview in Dhaka, the lead asks: 'Tell me about a stubborn bug or production failure you diagnosed, how you isolated the root cause, and what test prevented it from returning.'",
    challengeScenarioBn:
      "ঢাকার একটি সফটওয়্যার কোম্পানির জুনিয়র ইঞ্জিনিয়ার ইন্টারভিউতে আপনাকে জিজ্ঞাসা করা হলো: 'আপনার সমাধান করা একটি জটিল বাগ বা সিস্টেম ত্রুটি কীভাবে শনাক্ত করেছেন এবং পুনরাবৃত্তি রোধে কী টেস্ট যোগ করেছেন?'",
    challengeDeliverableEn:
      "Write your STAR + Root-Cause Debugging response with specific technical steps and verification metrics.",
    challengeDeliverableBn:
      "STAR পদ্ধতি ও রুট-কজ ডিবাগিং ধাপসহ আপনার উত্তর লিখুন এবং যাচাইয়ের পরিমাপ উল্লেখ করুন।",
    challengeReflectionEn:
      "Which technical claim in your answer would be hardest to defend if the interviewer asked to see your code?",
    challengeReflectionBn:
      "ইন্টারভিউয়ার যদি আপনার কোড দেখতে চান, তবে উত্তরের কোন অংশটি প্রমাণ করা সবচেয়ে কঠিন হবে?",
  },
  "bba-bank-mt": {
    assessmentPromptEn:
      "Pick a Bangladeshi commercial bank or FMCG company. Explain one operational or credit-risk challenge they face today, and how your analytical skills from BBA prepare you to contribute as a Management Trainee.",
    assessmentPromptBn:
      "বাংলাদেশের একটি বাণিজ্যিক ব্যাংক বা এফএমসিজি প্রতিষ্ঠান বেছে নিন। তারা বর্তমানে কোন একটি অপারেশনাল বা ক্রেডিট-রিস্ক চ্যালেঞ্জের মুখোমুখি হচ্ছে এবং বিবিএ থেকে অর্জিত বিশ্লেষণী দক্ষতা দিয়ে আপনি কীভাবে ম্যানেজমেন্ট ট্রেইনি হিসেবে অবদান রাখবেন তা লিখুন।",
    evaluationCriteriaEn: [
      "Awareness of Bangladesh banking/FMCG realities",
      "Analytical link between problem and business impact",
      "Structured Management Trainee positioning",
    ],
    evaluationCriteriaBn: [
      "বাংলাদেশের ব্যাংকিং বা ব্যবসার বাস্তব পরিস্থিতি সম্পর্কে ধারণা",
      "সমস্যা ও ব্যবসায়িক প্রভাবের যৌক্তিক বিশ্লেষণ",
      "ম্যানেজমেন্ট ট্রেইনি হিসেবে নিজের দক্ষতার সুস্পষ্ট উপস্থাপন",
    ],
    learningGuidanceEn: "Ground your answer in real Bangladesh market dynamics (SME credit, digital adoption, NPLs) rather than generic textbook definitions.",
    learningGuidanceBn: "পাঠ্যবইয়ের সাধারণ সংজ্ঞার বদলে বাংলাদেশের বাজারের বাস্তব উদাহরণ (এসএমই ঋণ, ডিজিটাল সেবা, খেলাপি ঋণ) ব্যবহার করুন।",
    challengeScenarioEn:
      "A Bank MT assessment panel presents a case: 'Branch digital adoption is lagging among SME clients despite a mobile app launch.' Outline your diagnostic approach.",
    challengeScenarioBn:
      "একটি ব্যাংক এমটি প্যানেল কেস স্টাডি দিল: 'মোবাইল অ্যাপ চালুর পরও এসএমই গ্রাহকদের মধ্যে ডিজিটাল ব্যবহার কম।' আপনি কীভাবে সমস্যার মূল কারণ নির্ণয় করবেন?",
    challengeDeliverableEn:
      "Write a structured 3-point diagnosis (root causes, customer friction, measurable 60-day pilot).",
    challengeDeliverableBn:
      "৩-দফা বিশ্লেষণ লিখুন: মূল কারণ, গ্রাহকের অসুবিধা এবং ৬০ দিনের পরিমাপযোগ্য পাইলট পরিকল্পনা।",
    challengeReflectionEn:
      "Did you rely on generic business buzzwords, or did you ground your answer in specific Bangladesh SME realities?",
    challengeReflectionBn:
      "আপনি কি সাধারণ ব্যবসায়িক শব্দের ওপর নির্ভর করেছেন, নাকি বাংলাদেশের এসএমই বাস্তবতা তুলে ধরেছেন?",
  },
  "engineering-industry": {
    assessmentPromptEn:
      "Describe an engineering lab or capstone design you worked on. Highlight the real-world constraints (cost, safety tolerance, power/material limits) you had to balance.",
    assessmentPromptBn:
      "আপনার করা একটি ইঞ্জিনিয়ারিং ল্যাব বা ক্যাপস্টোন ডিজাইন বর্ণনা করুন। সেখানে খরচ, নিরাপত্তা সীমা বা উপাদানের সীমাবদ্ধতার মতো কোন বাস্তব বিষয়গুলোর মধ্যে ভারসাম্য রাখতে হয়েছে তা লিখুন।",
    evaluationCriteriaEn: [
      "Explicit identification of engineering constraints",
      "Safety and reliability awareness",
      "Practical trade-off reasoning",
    ],
    evaluationCriteriaBn: [
      "ইঞ্জিনিয়ারিং সীমাবদ্ধতার স্পষ্ট উল্লেখ",
      "নিরাপত্তা ও নির্ভরযোগ্যতা সম্পর্কে সচেতনতা",
      "বাস্তবসম্মত ট্রেড-অফ বিশ্লেষণ",
    ],
    learningGuidanceEn: "Industry employers look for engineers who respect tolerances, cost, and safety—not just ideal lab equations.",
    learningGuidanceBn: "শিল্পপ্রতিষ্ঠান শুধু তাত্ত্বিক সমীকরণ নয়, বরং নিরাপত্তা, খরচ এবং সীমাবদ্ধতা বোঝা ইঞ্জিনিয়ারদের খোঁজে।",
    challengeScenarioEn:
      "On a factory floor or site visit, an unexpected equipment tolerance drift threatens product quality and safety deadlines.",
    challengeScenarioBn:
      "একটি কারখানা বা সাইটে যন্ত্রের টলারেন্স বিচ্যুতির কারণে পণ্যের মান ও নিরাপত্তা ঝুঁকির মুখে পড়েছে।",
    challengeDeliverableEn:
      "Write your step-by-step root-cause inspection plan, immediate safety containment, and long-term corrective control.",
    challengeDeliverableBn:
      "ধাপে ধাপে রুট-কজ পরিদর্শন পরিকল্পনা, তাৎক্ষণিক নিরাপত্তা ব্যবস্থা এবং দীর্ঘমেয়াদী সমাধান লিখুন।",
    challengeReflectionEn:
      "What constraint (cost, downtime, or safety) was hardest to balance in your recommendation?",
    challengeReflectionBn:
      "আপনার সমাধানে খরচ, সময় নষ্ট নাকি নিরাপত্তা—কোন বিষয়টি সামলানো সবচেয়ে কঠিন ছিল?",
  },
  "job-search-recovery": {
    assessmentPromptEn:
      "Reflect on a recent job application rejection or stalled interview process. Separate external factors you cannot control from 2 specific skill or positioning gaps you can fix in the next 14 days.",
    assessmentPromptBn:
      "সাম্প্রতিক কোনো চাকরির প্রত্যাখ্যান বা থেমে যাওয়া ইন্টারভিউ প্রক্রিয়া বিশ্লেষণ করুন। আপনার নিয়ন্ত্রণের বাইরের বিষয়গুলো আলাদা করে আগামী ১৪ দিনে সমাধানযোগ্য ২টি সুনির্দিষ্ট দক্ষতা বা উপস্থাপনার ঘাটতি লিখুন।",
    evaluationCriteriaEn: [
      "Objective separation of controllable vs. external factors",
      "Specificity of identified skill/evidence gaps",
      "Actionable 14-day recovery focus",
    ],
    evaluationCriteriaBn: [
      "নিয়ন্ত্রণযোগ্য ও বাহ্যিক কারণের বস্তুনিষ্ঠ পৃথকীকরণ",
      "সুনির্দিষ্ট দক্ষতা বা প্রমাণের ঘাটতি চিহ্নিতকরণ",
      "আগামী ১৪ দিনের কার্যকর পুনরুদ্ধার পরিকল্পনা",
    ],
    learningGuidanceEn: "Rejection is data, not a verdict. Focus on replacing generic resume claims with one verifiable artifact.",
    learningGuidanceBn: "প্রত্যাখ্যান মানে ব্যর্থতা নয়, বরং তথ্য। সাধারণ দাবির বদলে একটি যাচাইযোগ্য কাজের প্রমাণ তৈরি করুন।",
    challengeScenarioEn:
      "After 10+ applications with few callbacks, you need to rebuild your positioning from 'general graduate' to 'evidence-backed candidate'.",
    challengeScenarioBn:
      "১০টির বেশি আবেদনের পরও সাড়া না পেয়ে আপনাকে 'সাধারণ স্নাতক' থেকে 'প্রমাণভিত্তিক প্রার্থী' হিসেবে নিজেকে উপস্থাপন করতে হবে।",
    challengeDeliverableEn:
      "Draft a concrete 14-day recovery sprint: 1 weak project/skill to upgrade, 1 verifiable artifact to build, and how you will pitch it.",
    challengeDeliverableBn:
      "১৪ দিনের পুনরুদ্ধার পরিকল্পনা লিখুন: ১টি দুর্বল দক্ষতা উন্নয়ন, ১টি প্রমাণযোগ্য কাজ তৈরি এবং সেটি উপস্থাপনের কৌশল।",
    challengeReflectionEn:
      "What unhelpful narrative about rejection were you telling yourself, and what objective evidence replaces it?",
    challengeReflectionBn:
      "প্রত্যাখ্যান নিয়ে কোন নেতিবাচক ধারণা আপনার কাজে বাধা দিচ্ছিল এবং কোন বাস্তব প্রমাণ তার জায়গা নেবে?",
  },
  "post-job-placement": {
    assessmentPromptEn:
      "You just started a new role and realize a task assigned to you has ambiguous requirements and a tight deadline. Explain how you clarify expectations and communicate progress early.",
    assessmentPromptBn:
      "নতুন চাকরিতে যোগ দেওয়ার পর দেখলেন আপনাকে দেওয়া একটি কাজের নির্দেশনা অস্পষ্ট এবং সময়সীমা খুব কম। আপনি কীভাবে প্রত্যাশা স্পষ্ট করবেন এবং শুরুতেই অগ্রগতি জানাবেন?",
    evaluationCriteriaEn: [
      "Proactive clarification of ambiguity",
      "Early stakeholder communication",
      "Ownership without silent stalling",
    ],
    evaluationCriteriaBn: [
      "অস্পষ্টতা দূর করতে সক্রিয় প্রশ্ন করা",
      "সময়মতো স্টেকহোল্ডারদের আপডেট দেওয়া",
      "চুপচাপ আটকে না থেকে দায়িত্বশীল আচরণ",
    ],
    learningGuidanceEn: "Early-career trust is built by surfacing blockers early with proposed options.",
    learningGuidanceBn: "কর্মজীবনের শুরুতে সমস্যা লুকিয়ে না রেখে সম্ভাব্য সমাধানসহ আগেভাগে জানানো বিশ্বাসযোগ্যতা বাড়ায়।",
    challengeScenarioEn:
      "In your second week on the job, you discover a dependency delay from another team that puts Friday's deliverable at risk.",
    challengeScenarioBn:
      "চাকরির দ্বিতীয় সপ্তাহে আপনি দেখলেন অন্য দলের বিলম্বের কারণে শুক্রবারের ডেলিভারেবল ঝুঁকিতে পড়েছে।",
    challengeDeliverableEn:
      "Write a concise escalation update to your manager proposing two practical options rather than just reporting a problem.",
    challengeDeliverableBn:
      "ম্যানেজারকে শুধু সমস্যার কথা না জানিয়ে দুটি বাস্তবসম্মত বিকল্পসহ একটি সংক্ষিপ্ত আপডেট লিখুন।",
    challengeReflectionEn:
      "How did you balance taking ownership without overpromising?",
    challengeReflectionBn:
      "অতিরিক্ত প্রতিশ্রুতি না দিয়ে কীভাবে দায়িত্বশীলতা বজায় রাখলেন?",
  },
  "bank-mt-viva": {
    assessmentPromptEn:
      "A viva board asks: 'Why should we hire you over 500 other BBA/Economics graduates, and how do you handle ethical pressure on a credit target?' Write your composed, evidence-backed response.",
    assessmentPromptBn:
      "ভাইভা বোর্ড জিজ্ঞাসা করল: '৫০০ জন গ্র্যাজুয়েটের মধ্যে আপনাকে কেন নেব, এবং ঋণ লক্ষ্যমাত্রা পূরণে নৈতিক চাপ এলে কীভাবে সামলাবেন?' আপনার সংযত ও প্রমাণভিত্তিক উত্তর লিখুন।",
    evaluationCriteriaEn: [
      "Differentiated value backed by evidence",
      "Ethical clarity and composure under pressure",
      "Concise viva-ready structure",
    ],
    evaluationCriteriaBn: [
      "প্রমাণসহ নিজের স্বতন্ত্র যোগ্যতা উপস্থাপন",
      "চাপের মুখে নৈতিক দৃঢ়তা ও সংযম",
      "ভাইভা উপযোগী সংক্ষিপ্ত ও স্পষ্ট কাঠামো",
    ],
    learningGuidanceEn: "Viva panels test composure and integrity under follow-up pressure more than memorized definitions.",
    learningGuidanceBn: "ভাইভা বোর্ড মুখস্থ সংজ্ঞার চেয়ে চাপের মুখে আপনার মানসিক স্থিরতা ও সততা যাচাই করে।",
    challengeScenarioEn:
      "In a 5-minute Bangladesh Bank / private bank MT viva, a panelist interrupts your answer and challenges your view on inflation or NPLs.",
    challengeScenarioBn:
      "৫ মিনিটের ব্যাংক এমটি ভাইভাতে একজন পরীক্ষক আপনার কথার মাঝখানে থামিয়ে মুদ্রাস্ফীতি বা খেলাপি ঋণ বিষয়ে আপনার মতামতকে চ্যালেঞ্জ করলেন।",
    challengeDeliverableEn:
      "Write a structured 90-second viva response that stays calm, acknowledges nuance, and backs your view with clear reasoning.",
    challengeDeliverableBn:
      "শান্ত থেকে যুক্তি ও বাস্তবতা তুলে ধরে ৯০ সেকেন্ডের একটি কাঠামোগত ভাইভা উত্তর লিখুন।",
    challengeReflectionEn:
      "Where might your tone sound memorized rather than genuinely reasoned?",
    challengeReflectionBn:
      "আপনার উত্তরের কোন অংশটি স্বতঃস্ফূর্ত যুক্তির বদলে মুখস্থ মনে হতে পারে?",
  },
  "technical-interview-prep": {
    assessmentPromptEn:
      "Given an ambiguous problem ('Design a rate limiter or URL shortener for 100k daily users'), list 3 clarifying questions you would ask BEFORE writing code, and explain one key data-structure trade-off.",
    assessmentPromptBn:
      "একটি অস্পষ্ট টেকনিক্যাল সমস্যা ('দৈনিক ১ লক্ষ ব্যবহারকারীর জন্য একটি রেট-লিমিটার বা ইউআরএল শর্টনার ডিজাইন করুন') দেওয়া হলে কোড লেখার আগে আপনি কোন ৩টি স্পষ্টীকরণ প্রশ্ন করবেন এবং কোন ডেটা-স্ট্রাকচার ট্রেড-অফ বিবেচনা করবেন?",
    evaluationCriteriaEn: [
      "Quality of clarifying questions before coding",
      "Accurate time/space or architecture trade-off",
      "Edge-case awareness",
    ],
    evaluationCriteriaBn: [
      "কোড লেখার আগে সঠিক প্রশ্ন করার দক্ষতা",
      "সময়, মেমোরি বা আর্কিটেকচারাল ট্রেড-অফের সঠিক ব্যাখ্যা",
      "এজ-কেস সম্পর্কে সচেতনতা",
    ],
    learningGuidanceEn: "Senior interviewers evaluate how you narrow ambiguity and reason aloud—not just final syntax.",
    learningGuidanceBn: "ইন্টারভিউয়াররা শুধু কোডের সিনট্যাক্স নয়, বরং অস্পষ্টতা দূর করে কীভাবে ধাপে ধাপে চিন্তা করেন তা দেখেন।",
    challengeScenarioEn:
      "You are in a live coding/system interview and get stuck mid-way on an edge case.",
    challengeScenarioBn:
      "লাইভ কোডিং বা সিস্টেম ডিজাইন ইন্টারভিউয়ের মাঝপথে একটি এজ-কেস নিয়ে আপনি আটকে গেছেন।",
    challengeDeliverableEn:
      "Write out how you would verbalize your thinking aloud, test a small concrete input by hand, and narrow down the bug.",
    challengeDeliverableBn:
      "চুপ না থেকে কীভাবে চিন্তাভাবনা মুখে প্রকাশ করবেন, ছোট ইনপুট দিয়ে হাতে পরীক্ষা করবেন এবং ত্রুটি খুঁজে বের করবেন তা লিখুন।",
    challengeReflectionEn:
      "Do you tend to go silent when stuck, and what verbal checkpoint will you practice?",
    challengeReflectionBn:
      "আটকে গেলে কি আপনি চুপ হয়ে যান? তখন কথা বলার জন্য কোন কৌশলটি অনুশীলন করবেন?",
  },
  "university-career-offices": {
    assessmentPromptEn:
      "From a graduate or placement coordinator perspective, what 3 verifiable evidence artifacts (beyond CGPA) best prove a final-year student is ready for industry?",
    assessmentPromptBn:
      "একজন স্নাতক বা প্লেসমেন্ট সমন্বয়কারীর দৃষ্টিকোণ থেকে, সিজিপিএ-এর বাইরে কোন ৩টি যাচাইযোগ্য কাজের প্রমাণ একজন শিক্ষার্থীর কর্মক্ষেত্র প্রস্তুতি সবচেয়ে ভালোভাবে তুলে ধরে?",
    evaluationCriteriaEn: [
      "Evidence-based readiness criteria beyond CGPA",
      "Verifiability by employers",
      "Distinction from AI-generated fluff",
    ],
    evaluationCriteriaBn: [
      "সিজিপিএ-এর বাইরে প্রমাণভিত্তিক প্রস্তুতির মানদণ্ড",
      "নিয়োগকর্তাদের দ্বারা সহজে যাচাইযোগ্যতা",
      "এআই-নির্ভর ভুয়া পোর্টফোলিও থেকে পৃথকীকরণ",
    ],
    learningGuidanceEn: "Institutional placement dashboards are deferred post-MVP; focus on building standardized, employer-verifiable evidence.",
    learningGuidanceBn: "প্রাতিষ্ঠানিক ড্যাশবোর্ড এমভিপি-পরবর্তী ধাপে আসবে; এখন নিয়োগকর্তা-যাচাইযোগ্য প্রমাণের মানদণ্ড তৈরি করুন।",
    challengeScenarioEn:
      "A university career cell wants to standardize how graduating students present independent project proof to employers.",
    challengeScenarioBn:
      "একটি বিশ্ববিদ্যালয়ের ক্যারিয়ার সেল শিক্ষার্থীদের স্বাধীন প্রজেক্ট প্রমাণ উপস্থাপনের একটি মানদণ্ড তৈরি করতে চায়।",
    challengeDeliverableEn:
      "Propose a 3-part standardized readiness checklist that employers can verify in under 3 minutes.",
    challengeDeliverableBn:
      "নিয়োগকর্তারা ৩ মিনিটের কম সময়ে যাচাই করতে পারেন এমন ৩-দফা প্রস্তুতি চেকলিস্ট প্রস্তাব করুন।",
    challengeReflectionEn:
      "How does this checklist prevent students from submitting unverified AI-generated portfolios?",
    challengeReflectionBn:
      "এই চেকলিস্ট কীভাবে শিক্ষার্থীদের যাচাইবিহীন এআই-তৈরি পোর্টফোলিও জমা দেওয়া প্রতিরোধ করবে?",
  },

  // App 2: Personal Development (4)
  "spoken-english-interviews": {
    assessmentPromptEn:
      "An interviewer says: 'Walk me through a challenge you overcame.' Write the exact 4 spoken bullet anchors you would use to speak naturally in English for 90 seconds—without memorizing a word-for-word script.",
    assessmentPromptBn:
      "ইন্টারভিউয়ার বললেন: 'আপনার কাটিয়ে ওঠা একটি চ্যালেঞ্জ সম্পর্কে বলুন।' শব্দে শব্দে মুখস্থ স্ক্রিপ্টের বদলে ৯০ সেকেন্ড সাবলীল ইংরেজিতে বলার জন্য ৪টি মূল বুলেট-অ্যাঙ্কর লিখুন।",
    evaluationCriteriaEn: [
      "Natural spoken anchor structure (not a rigid script)",
      "Clarity and simplicity of conversational English",
      "Concrete action and outcome focus",
    ],
    evaluationCriteriaBn: [
      "মুখস্থ স্ক্রিপ্টের বদলে স্বাভাবিক কথোপকথনের কাঠামো",
      "সহজ ও স্পষ্ট কথ্য ইংরেজির ব্যবহার",
      "বাস্তব পদক্ষেপ ও ফলাফলের উল্লেখ",
    ],
    learningGuidanceEn: "Memorized paragraphs sound robotic and break when interrupted. Speak from 3–4 clear story anchors.",
    learningGuidanceBn: "মুখস্থ অনুচ্ছেদ যান্ত্রিক শোনায় এবং প্রশ্ন করলে আটকে যায়। ৩-৪টি মূল পয়েন্ট ধরে স্বাভাবিক ইংরেজিতে বলুন।",
    challengeScenarioEn:
      "You tend to translate sentences mentally from Bangla to English under interview pressure, causing pauses.",
    challengeScenarioBn:
      "ইন্টারভিউয়ের চাপে আপনি মনে মনে বাংলা থেকে ইংরেজিতে অনুবাদ করতে গিয়ে থেমে যান।",
    challengeDeliverableEn:
      "Write a 3-part spoken structure (Context → Action → Result) in simple, clear conversational English plus 2 transition phrases you can use when thinking.",
    challengeDeliverableBn:
      "সহজ ইংরেজিতে ৩-ধাপের কাঠামো (Context → Action → Result) এবং ভাবার সময় ব্যবহারের জন্য ২টি ট্রানজিশন বাক্যাংশ লিখুন।",
    challengeReflectionEn:
      "Which complex words in your draft could you replace with simpler, clearer spoken English?",
    challengeReflectionBn:
      "আপনার খসড়ার কোন জটিল শব্দগুলো বাদ দিয়ে আরও সহজ ও স্পষ্ট ইংরেজি ব্যবহার করা যায়?",
  },
  "workplace-writing": {
    assessmentPromptEn:
      "A client or manager sends an unclear request with missing deadlines. Write a polite, crisp 5-sentence email that confirms scope, surfaces the missing detail, and proposes a timeline.",
    assessmentPromptBn:
      "একজন ক্লায়েন্ট বা ম্যানেজার অস্পষ্ট নির্দেশনা ও সময়সীমাহীন একটি অনুরোধ পাঠিয়েছেন। কাজের পরিধি নিশ্চিত করে, অনুপস্থিত তথ্য জানতে চেয়ে এবং সময়সীমা প্রস্তাব করে ৫ বাক্যের একটি ভদ্র ও স্পষ্ট ইমেইল লিখুন।",
    evaluationCriteriaEn: [
      "Clarity and brevity (actionable in first 2 sentences)",
      "Constructive, professional tone",
      "Explicit timeline and next-step confirmation",
    ],
    evaluationCriteriaBn: [
      "প্রথম ২ বাক্যেই মূল বক্তব্যের স্পষ্টতা",
      "ভদ্র ও পেশাদার ভাষা",
      "সময়সীমা ও পরবর্তী পদক্ষেপের সুনির্দিষ্ট উল্লেখ",
    ],
    learningGuidanceEn: "Busy managers scan emails in 15 seconds. Put the key ask and proposed timeline up front.",
    learningGuidanceBn: "ব্যস্ত ম্যানেজাররা ১৫ সেকেন্ডে ইমেইল পড়েন; তাই মূল অনুরোধ ও সময়সীমা শুরুতেই রাখুন।",
    challengeScenarioEn:
      "You need to inform stakeholders that a deliverable will be 24 hours late due to a data verification issue.",
    challengeScenarioBn:
      "তথ্য যাচাইয়ের সমস্যার কারণে একটি কাজ জমা দিতে ২৪ ঘণ্টা দেরি হবে—তা স্টেকহোল্ডারদের জানাতে হবে।",
    challengeDeliverableEn:
      "Draft the subject line and 5-sentence email taking ownership, explaining the reason briefly, and stating the exact new delivery time.",
    challengeDeliverableBn:
      "দায়িত্বশীলতা বজায় রেখে সংক্ষিপ্ত কারণ ও নতুন নির্ধারিত সময় উল্লেখ করে সাবজেক্ট লাইনসহ ৫ বাক্যের ইমেইল লিখুন।",
    challengeReflectionEn:
      "Did your email put the key action/timeline in the first two sentences?",
    challengeReflectionBn:
      "আপনার ইমেইলের প্রথম দুই বাক্যেই কি মূল সময়সীমা ও পদক্ষেপ স্পষ্ট ছিল?",
  },
  "teamwork-ownership-feedback": {
    assessmentPromptEn:
      "A teammate repeatedly misses group meetings, leaving you to finish their part before a deadline. How do you give them direct, constructive feedback without passive-aggressiveness?",
    assessmentPromptBn:
      "একজন সহকর্মী বারবার দলীয় মিটিং মিস করছেন এবং ডেডলাইনের আগে আপনাকে তাঁর অংশটুকু করতে হচ্ছে। রাগ বা ব্যঙ্গ না করে কীভাবে সরাসরি ও গঠনমূলক ফিডব্যাক দেবেন?",
    evaluationCriteriaEn: [
      "Directness paired with respect (non-blaming)",
      "Focus on observable impact and shared deadline",
      "Clear agreement on next actions",
    ],
    evaluationCriteriaBn: [
      "দোষারোপ ছাড়া সরাসরি ও সম্মানজনক যোগাযোগ",
      "কাজের প্রভাব ও সময়সীমার ওপর গুরুত্ব",
      "পরবর্তী করণীয় সম্পর্কে স্পষ্ট সমঝোতা",
    ],
    learningGuidanceEn: "Describe observable behavior and its impact on the team rather than attacking character.",
    learningGuidanceBn: "ব্যক্তিগত আক্রমণের বদলে নির্দিষ্ট আচরণ এবং দলের কাজের ওপর তার প্রভাব তুলে ধরুন।",
    challengeScenarioEn:
      "Your team lead critiques your work sharply in a group review. You feel defensive at first.",
    challengeScenarioBn:
      "গ্রুপ রিভিউতে টিম লিড আপনার কাজের তীব্র সমালোচনা করলেন, যা শুনে প্রথমে আপনার আত্মরক্ষামূলক মনে হলো।",
    challengeDeliverableEn:
      "Write how you would respond in the moment to extract actionable feedback, and list 2 concrete changes you would make next.",
    challengeDeliverableBn:
      "তাৎক্ষণিকভাবে কীভাবে শান্ত থেকে কার্যকর ফিডব্যাক নেবেন এবং পরবর্তীতে কোন ২টি পরিবর্তন আনবেন তা লিখুন।",
    challengeReflectionEn:
      "What separates defensive justification from genuine ownership?",
    challengeReflectionBn:
      "আত্মরক্ষামূলক অজুহাত এবং প্রকৃত দায়িত্ববোধের মধ্যে পার্থক্য কী?",
  },
  "final-year-goal-setting": {
    assessmentPromptEn:
      "You are in your final year (or newly graduated) balancing thesis, job prep, and family expectations. Define 2 realistic 90-day priorities and 1 distraction you will intentionally drop.",
    assessmentPromptBn:
      "আপনি চূড়ান্ত বর্ষে বা সদ্য স্নাতক—থিসিস, চাকরির প্রস্তুতি এবং পারিবারিক প্রত্যাশার মধ্যে ভারসাম্য রাখছেন। আগামী ৯০ দিনের জন্য ২টি বাস্তবসম্মত অগ্রাধিকার এবং সচেতনভাবে বাদ দেওয়ার মতো ১টি বিভ্রান্তি নির্ধারণ করুন।",
    evaluationCriteriaEn: [
      "Realistic 90-day scope and constraint awareness",
      "Explicit trade-off (what to drop)",
      "Measurable weekly checkpoint",
    ],
    evaluationCriteriaBn: [
      "৯০ দিনের বাস্তবসম্মত লক্ষ্য ও সীমাবদ্ধতার ধারণা",
      "সচেতনভাবে কী বাদ দেবেন তার স্পষ্ট সিদ্ধান্ত",
      "সাপ্তাহিক পরিমাপযোগ্য যাচাই প্রক্রিয়া",
    ],
    learningGuidanceEn: "OBHASH never issues psychological diagnoses; focus on practical habits and verifiable weekly actions.",
    learningGuidanceBn: "OBHASH কোনো মনস্তাত্ত্বিক নির্ণয় দেয় না; বাস্তব অভ্যাস ও সাপ্তাহিক কাজের ওপর গুরুত্ব দিন।",
    challengeScenarioEn:
      "Three weeks into your post-graduation plan, you fall behind on your schedule and feel overwhelmed.",
    challengeScenarioBn:
      "স্নাতকোত্তর পরিকল্পনার তিন সপ্তাহ পর আপনি সময়সূচিতে পিছিয়ে পড়েছেন এবং মানসিক চাপ অনুভব করছেন।",
    challengeDeliverableEn:
      "Write a realistic reset plan: narrow down to one weekly non-negotiable habit and a Friday 15-minute review check.",
    challengeDeliverableBn:
      "একটি বাস্তবসম্মত রিসেট পরিকল্পনা লিখুন: সপ্তাহের একটি অপরিহার্য অভ্যাস এবং শুক্রবারের ১৫ মিনিটের রিভিউ নিয়ম।",
    challengeReflectionEn:
      "How can you tell whether a goal is genuinely yours versus social pressure?",
    challengeReflectionBn:
      "কোনো লক্ষ্য আপনার নিজের নাকি সামাজিক চাপের ফল—তা কীভাবে বুঝবেন?",
  },

  // App 3: Critical Thinking (3)
  "bcs-preliminary-reasoning": {
    assessmentPromptEn:
      "Analyze this reasoning puzzle: 'All efficient civil servants verify field data. Some district officers are not efficient. Therefore, no district officers verify field data.' Identify the exact logical fallacy and explain why the conclusion does not follow.",
    assessmentPromptBn:
      "এই যুক্তিটি বিশ্লেষণ করুন: 'সকল দক্ষ সরকারি কর্মকর্তা মাঠ পর্যায়ের তথ্য যাচাই করেন। কিছু জেলা কর্মকর্তা দক্ষ নন। অতএব, কোনো জেলা কর্মকর্তা মাঠ পর্যায়ের তথ্য যাচাই করেন না।' এখানে যুক্তির ত্রুটিটি চিহ্নিত করুন এবং কেন সিদ্ধান্তটি সঠিক নয় তা ব্যাখ্যা করুন।",
    evaluationCriteriaEn: [
      "Accurate identification of the illicit quantifier / set fallacy",
      "Clear counter-example disproving the conclusion",
      "Step-by-step deductive clarity",
    ],
    evaluationCriteriaBn: [
      "যুক্তির ত্রুটি (অবৈধ সিদ্ধান্ত) সঠিকভাবে চিহ্নিতকরণ",
      "সিদ্ধান্ত ভুল প্রমাণের জন্য স্পষ্ট পাল্টা উদাহরণ",
      "ধাপে ধাপে যৌক্তিক ব্যাখ্যা",
    ],
    learningGuidanceEn: "In BCS mental ability, test syllogisms with small set diagrams or counter-examples instead of gut feeling.",
    learningGuidanceBn: "বিসিএস মানসিক দক্ষতায় অনুমানের বদলে ছোট সেট ডায়াগ্রাম বা পাল্টা উদাহরণ দিয়ে যুক্তি যাচাই করুন।",
    challengeScenarioEn:
      "In BCS Mental Ability / Analytical Reasoning, two answer choices look plausible under a 45-second time limit.",
    challengeScenarioBn:
      "বিসিএস মানসিক দক্ষতা পরীক্ষায় ৪৫ সেকেন্ডের মধ্যে দুটি উত্তরই সঠিক মনে হচ্ছে।",
    challengeDeliverableEn:
      "Show your step-by-step elimination method: state the hidden assumption, test a counter-example, and prove why the other choice fails.",
    challengeDeliverableBn:
      "ধাপে ধাপে বাদ দেওয়ার পদ্ধতি দেখান: লুকানো অনুমান লিখুন, পাল্টা উদাহরণ দিন এবং অন্য বিকল্পটি কেন ভুল তা প্রমাণ করুন।",
    challengeReflectionEn:
      "Where did intuition tempt you toward the wrong conclusion before checking the premises?",
    challengeReflectionBn:
      "শর্তগুলো যাচাই করার আগে কোন অংশে অনুমান আপনাকে ভুল উত্তরের দিকে টেনে নিয়ে যাচ্ছিল?",
  },
  "ielts-writing-arguments": {
    assessmentPromptEn:
      "IELTS Task 2 Prompt: 'Some believe university education should focus purely on job skills, while others argue broad critical inquiry matters more.' Present a balanced analysis with 1 concrete example and a nuanced conclusion.",
    assessmentPromptBn:
      "IELTS Task 2 প্রশ্ন: 'কেউ মনে করেন বিশ্ববিদ্যালয় শিক্ষা শুধু চাকরির দক্ষতায় সীমাবদ্ধ থাকা উচিত, আবার অন্যরা মনে করেন বিস্তৃত সমালোচনামূলক অনুসন্ধান বেশি জরুরি।' ১টি বাস্তব উদাহরণ ও ভারসাম্যপূর্ণ উপসংহারসহ বিশ্লেষণ লিখুন।",
    evaluationCriteriaEn: [
      "Balanced consideration of both positions",
      "Causal explanation supported by a specific example",
      "Nuanced thesis rather than one-sided assertion",
    ],
    evaluationCriteriaBn: [
      "উভয় পক্ষের যুক্তির ভারসাম্যপূর্ণ বিশ্লেষণ",
      "নির্দিষ্ট উদাহরণসহ কারণ-ফলাফল ব্যাখ্যা",
      "একপেশে দাবির বদলে পরিমিত ও যুক্তিসঙ্গত উপসংহার",
    ],
    learningGuidanceEn: "IELTS Band 7+ rewards logical progression, concession to counter-arguments, and concrete examples—not memorized templates.",
    learningGuidanceBn: "IELTS-এ ভালো স্কোরের জন্য মুখস্থ টেমপ্লেটের বদলে যুক্তির ধারাবাহিকতা, পাল্টা যুক্তির স্বীকৃতি এবং বাস্তব উদাহরণ প্রয়োজন।",
    challengeScenarioEn:
      "A draft essay repeats 'nowadays technology is very important' without developing a causal argument or counter-perspective.",
    challengeScenarioBn:
      "একটি খসড়া রচনায় কারণ বা পাল্টা যুক্তি ছাড়াই শুধু সাধারণ বাক্য বারবার লেখা হয়েছে।",
    challengeDeliverableEn:
      "Write one crisp body paragraph (Topic Sentence → Causal Explanation → Concrete Example → Counter-Perspective Concession).",
    challengeDeliverableBn:
      "একটি শক্তিশালী বডি প্যারাগ্রাফ লিখুন (মূল বাক্য → কারণ ব্যাখ্যা → বাস্তব উদাহরণ → পাল্টা যুক্তির স্বীকৃতি)।",
    challengeReflectionEn:
      "Does your paragraph prove a claim with reasoning, or merely state an opinion?",
    challengeReflectionBn:
      "আপনার অনুচ্ছেদটি কি যুক্তি দিয়ে দাবি প্রমাণ করেছে, নাকি শুধু মতামত প্রকাশ করেছে?",
  },
  "ai-literacy-teachers": {
    assessmentPromptEn:
      "A student submits an eloquent essay that cites two realistic-sounding research papers that do not exist. Explain how you would diagnose AI hallucination, verify provenance, and redesign the assignment.",
    assessmentPromptBn:
      "একজন শিক্ষার্থী এমন একটি চমৎকার রচনা জমা দিল যেখানে দুটি বাস্তবসম্মত শোনানো কিন্তু ভুয়া গবেষণাপত্রের উল্লেখ রয়েছে। আপনি কীভাবে এআই হ্যালুসিনেশন শনাক্ত করবেন, সূত্র যাচাই করবেন এবং অ্যাসাইনমেন্টটি নতুনভাবে সাজাবেন?",
    evaluationCriteriaEn: [
      "Accurate diagnosis of AI citation hallucination",
      "Primary-source verification steps",
      "AI-resilient assignment redesign",
    ],
    evaluationCriteriaBn: [
      "এআই-সৃষ্ট ভুয়া রেফারেন্স শনাক্ত করার সঠিক পদ্ধতি",
      "মূল সূত্র যাচাইয়ের কার্যকর ধাপ",
      "এআই-সহনশীল অ্যাসাইনমেন্ট ডিজাইন",
    ],
    learningGuidanceEn: "Effective AI literacy teaches students to verify provenance and defend reasoning orally, rather than relying on unreliable AI detectors.",
    learningGuidanceBn: "কার্যকর এআই সাক্ষরতা শিক্ষার্থীদের সূত্র যাচাই এবং মৌখিকভাবে নিজের যুক্তি ব্যাখ্যা করতে শেখায়।",
    challengeScenarioEn:
      "Fellow teachers in your department want to either ban AI completely or accept AI outputs uncritically.",
    challengeScenarioBn:
      "আপনার বিভাগের সহকর্মীরা হয় এআই সম্পূর্ণ নিষিদ্ধ করতে চান অথবা যাচাই ছাড়াই মেনে নিতে চান।",
    challengeDeliverableEn:
      "Write a 3-rule classroom AI Literacy Policy that teaches students when AI helps, how to verify every claim, and how to disclose assistance.",
    challengeDeliverableBn:
      "শ্রেণিকক্ষের জন্য ৩-দফা এআই সাক্ষরতা নীতিমালা লিখুন: কখন এআই ব্যবহার করা যাবে, কীভাবে তথ্য যাচাই করতে হবে এবং কীভাবে সহায়তা প্রকাশ করতে হবে।",
    challengeReflectionEn:
      "How does shifting from 'final-answer grading' to 'process + oral defense' protect real learning?",
    challengeReflectionBn:
      "'শুধু চূড়ান্ত উত্তর মূল্যায়ন' থেকে 'প্রক্রিয়া ও মৌখিক ব্যাখ্যা' পদ্ধতিতে গেলে কীভাবে প্রকৃত শেখা সুরক্ষিত হয়?",
  },

  // App 4: Lifelong Learning (8)
  "university-exam-planning": {
    assessmentPromptEn:
      "You have 14 days until 4 heavy university finals. Outline an active-recall & past-paper schedule instead of re-reading lecture slides.",
    assessmentPromptBn:
      "বিশ্ববিদ্যালয়ের ৪টি কঠিন ফাইনাল পরীক্ষার আগে আপনার হাতে ১৪ দিন সময় আছে। শুধু লেকচার স্লাইড বারবার না পড়ে অ্যাক্টিভ-রিকল ও বিগত প্রশ্ন সমাধানের একটি ১৪ দিনের পরিকল্পনা লিখুন।",
    evaluationCriteriaEn: [
      "Active recall / past-paper practice over passive reading",
      "Realistic 14-day prioritization across 4 subjects",
      "Self-testing checkpoint",
    ],
    evaluationCriteriaBn: [
      "নিষ্ক্রিয় রিডিংয়ের বদলে অ্যাক্টিভ-রিকল ও প্রশ্ন সমাধান",
      "৪টি বিষয়ের মধ্যে ১৪ দিনের বাস্তবসম্মত সময় বণ্টন",
      "নিজে পরীক্ষা দিয়ে যাচাইয়ের ব্যবস্থা",
    ],
    learningGuidanceEn: "Highlighting notes creates an illusion of mastery. Test yourself closed-book before reviewing.",
    learningGuidanceBn: "নোট হাইলাইট করলে শেখার ভ্রম তৈরি হয়; রিভিউয়ের আগে বই বন্ধ করে নিজেকে পরীক্ষা করুন।",
    challengeScenarioEn:
      "You spent 3 hours highlighting notes on a chapter, yet blanked out when trying to solve a past question.",
    challengeScenarioBn:
      "একটি অধ্যায়ের নোট হাইলাইট করতে ৩ ঘণ্টা ব্যয় করার পরও বিগত প্রশ্ন সমাধান করতে গিয়ে আপনি আটকে গেছেন।",
    challengeDeliverableEn:
      "Explain a 45-minute Feynman teach-back + closed-book recall routine for one difficult chapter.",
    challengeDeliverableBn:
      "একটি কঠিন অধ্যায়ের জন্য ৪৫ মিনিটের ফাইনম্যান টিচ-ব্যাক ও বই-বন্ধ রিকল রুটিন লিখুন।",
    challengeReflectionEn:
      "Why does passive re-reading feel productive even when retention is low?",
    challengeReflectionBn:
      "মনে না থাকলেও বারবার রিডিং পড়া কেন কার্যকর মনে হয়?",
  },
  "admission-test-prep": {
    assessmentPromptEn:
      "For competitive university admission tests, explain how you will track recurring mistakes using an Error Log rather than just solving random model tests.",
    assessmentPromptBn:
      "প্রতিযোগিতামূলক বিশ্ববিদ্যালয় ভর্তি পরীক্ষায় শুধু এলোমেলো মডেল টেস্ট না দিয়ে একটি 'এরর লগ' ব্যবহার করে কীভাবে বারবার হওয়া ভুলগুলো কমাবেন তা ব্যাখ্যা করুন।",
    evaluationCriteriaEn: [
      "Systematic error categorization",
      "Spaced re-testing of missed items",
      "Time and negative-marking awareness",
    ],
    evaluationCriteriaBn: [
      "ভুলের ধরন অনুযায়ী সুশৃঙ্খল শ্রেণিবিন্যাস",
      "ভুল হওয়া প্রশ্ন নির্দিষ্ট সময় পর পুনরায় পরীক্ষা করা",
      "সময় ও নেগেটিভ মার্কিং সম্পর্কে সচেতনতা",
    ],
    learningGuidanceEn: "Solving 100 new questions without reviewing your 15 mistakes repeats the same errors on exam day.",
    learningGuidanceBn: "ভুলগুলো পর্যালোচনা না করে শুধু নতুন প্রশ্ন সমাধান করলে পরীক্ষার হলে একই ভুল আবার হয়।",
    challengeScenarioEn:
      "You keep losing marks on the same type of quantitative/verbal question under negative-marking pressure.",
    challengeScenarioBn:
      "নেগেটিভ মার্কিংয়ের চাপে একই ধরনের গাণিতিক বা ভাষাগত প্রশ্নে বারবার নম্বর হারাচ্ছেন।",
    challengeDeliverableEn:
      "Describe your 3-column Error Log (Mistake Type, Root Gap, 48-Hour Re-Test Rule) and apply it to one tricky topic.",
    challengeDeliverableBn:
      "আপনার ৩-কলামের এরর লগ (ভুলের ধরন, মূল ঘাটতি, ৪৮ ঘণ্টার পুনরায় পরীক্ষার নিয়ম) একটি কঠিন বিষয়ে প্রয়োগ করে দেখান।",
    challengeReflectionEn:
      "Are your errors caused by conceptual gaps, rushing, or misreading conditions?",
    challengeReflectionBn:
      "আপনার ভুলগুলো কি ধারণার ঘাটতি, তাড়াহুড়ো নাকি প্রশ্ন ঠিকমতো না পড়ার কারণে হচ্ছে?",
  },
  "thesis-research-skills": {
    assessmentPromptEn:
      "State a narrow, testable thesis or research question in your field. Identify 2 potential biases in how literature could be cherry-picked to support it.",
    assessmentPromptBn:
      "আপনার বিষয়ের ওপর একটি সুনির্দিষ্ট ও পরীক্ষাযোগ্য গবেষণা প্রশ্ন (Research Question) লিখুন। সেটির পক্ষে শুধু অনুকূল গবেষণাপত্র বেছে নেওয়ার (Cherry-picking) ২টি সম্ভাব্য পক্ষপাত চিহ্নিত করুন।",
    evaluationCriteriaEn: [
      "Specificity and testability of research question",
      "Awareness of confirmation / selection bias",
      "Critical synthesis mindset",
    ],
    evaluationCriteriaBn: [
      "গবেষণা প্রশ্নের সুনির্দিষ্টতা ও পরীক্ষাযোগ্যতা",
      "সিলেকশন বা কনফার্মেশন বায়াস সম্পর্কে সচেতনতা",
      "সমালোচনামূলক সমন্বয় দৃষ্টিভঙ্গি",
    ],
    learningGuidanceEn: "A good literature review contrasts methods and surfaces gaps—never rely on unverified AI paper summaries.",
    learningGuidanceBn: "ভালো লিটারেচার রিভিউ শুধু সারসংক্ষেপ নয়, বরং বিভিন্ন পদ্ধতির তুলনা ও গবেষণার ঘাটতি তুলে ধরে।",
    challengeScenarioEn:
      "You found 15 papers on your topic, but your literature review reads like a disconnected list of summaries.",
    challengeScenarioBn:
      "আপনি ১৫টি গবেষণাপত্র পেয়েছেন, কিন্তু আপনার রিভিউটি বিচ্ছিন্ন কিছু সারসংক্ষেপের তালিকার মতো শোনাচ্ছে।",
    challengeDeliverableEn:
      "Synthesize a 1-paragraph thematic comparison contrasting two approaches and identifying the exact gap your study addresses.",
    challengeDeliverableBn:
      "দুটি পদ্ধতির তুলনা করে এবং আপনার গবেষণার নির্দিষ্ট ঘাটতি চিহ্নিত করে ১ অনুচ্ছেদের একটি সমন্বিত বিশ্লেষণ লিখুন।",
    challengeReflectionEn:
      "How did you verify that your cited claims came from primary evidence rather than AI summaries?",
    challengeReflectionBn:
      "আপনার উদ্ধৃত তথ্যগুলো এআই সারসংক্ষেপের বদলে মূল গবেষণাপত্র থেকে এসেছে তা কীভাবে নিশ্চিত করেছেন?",
  },
  "ai-tools-office-staff": {
    assessmentPromptEn:
      "Your office wants to use AI to summarize client spreadsheets and draft memos. Identify 2 data-privacy risks and write a safe anonymization rule before pasting anything into an AI tool.",
    assessmentPromptBn:
      "আপনার অফিস ক্লায়েন্টের স্প্রেডশিট সারাংশ করতে এবং মেমো লিখতে এআই ব্যবহার করতে চায়। ডেটা গোপনীয়তার ২টি ঝুঁকি চিহ্নিত করুন এবং এআই টুলে কিছু দেওয়ার আগে একটি নিরাপদ অ্যানোনিমাইজেশন নিয়ম লিখুন।",
    evaluationCriteriaEn: [
      "Identification of confidential/PII data risks",
      "Practical anonymization rule",
      "Human verification before sending memos",
    ],
    evaluationCriteriaBn: [
      "গোপনীয় ও ব্যক্তিগত তথ্যের ঝুঁকি শনাক্তকরণ",
      "বাস্তবসম্মত তথ্য গোপন (Anonymization) করার নিয়ম",
      "মেমো পাঠানোর আগে মানুষের যাচাই প্রক্রিয়া",
    ],
    learningGuidanceEn: "Never paste customer NIDs, salaries, or confidential contracts into public AI chats.",
    learningGuidanceBn: "গ্রাহকের এনআইডি, বেতন বা গোপনীয় চুক্তির তথ্য কখনো পাবলিক এআই চ্যাটে দেবেন না।",
    challengeScenarioEn:
      "An AI tool drafts a financial summary with a plausible-looking but wrong percentage calculation.",
    challengeScenarioBn:
      "একটি এআই টুল দেখতে সঠিক মনে হওয়া কিন্তু ভুল শতাংশ হিসাবসহ একটি আর্থিক সারসংক্ষেপ তৈরি করেছে।",
    challengeDeliverableEn:
      "Write a 4-step Office AI Verification Checklist (Privacy Scrub → Prompt Context → Number Cross-Check → Human Sign-Off).",
    challengeDeliverableBn:
      "৪-ধাপের অফিস এআই যাচাই চেকলিস্ট লিখুন (গোপনীয়তা পরিষ্কার → প্রম্পট প্রসঙ্গ → সংখ্যা যাচাই → চূড়ান্ত অনুমোদন)।",
    challengeReflectionEn:
      "Which office tasks should NEVER be delegated to external AI tools?",
    challengeReflectionBn:
      "অফিসের কোন কাজগুলো কখনোই বাহ্যিক এআই টুলের ওপর ছেড়ে দেওয়া উচিত নয়?",
  },
  "fresh-hire-90-day": {
    assessmentPromptEn:
      "In your first 30 days at a company, how do you systematically map team workflows, key stakeholders, and unwritten rules without bothering your manager every hour?",
    assessmentPromptBn:
      "কোনো প্রতিষ্ঠানে যোগ দেওয়ার প্রথম ৩০ দিনে ম্যানেজারকে প্রতি ঘণ্টায় বিরক্ত না করে কীভাবে দলের কাজের ধারা, মূল স্টেকহোল্ডার এবং অলিখিত নিয়মগুলো বুঝে নেবেন?",
    evaluationCriteriaEn: [
      "Structured self-directed onboarding strategy",
      "Respectful, batched questioning",
      "Documentation and verification habit",
    ],
    evaluationCriteriaBn: [
      "সুশৃঙ্খল স্ব-নিয়ন্ত্রিত অনবোর্ডিং কৌশল",
      "গুছিয়ে ও সময় বাঁচিয়ে প্রশ্ন করার অভ্যাস",
      "কাজের নথিপত্র তৈরি ও যাচাইয়ের প্রবণতা",
    ],
    learningGuidanceEn: "Document what you learn in your first 90 days; proving you understand a workflow beats passively shadowing.",
    learningGuidanceBn: "প্রথম ৯০ দিনে যা শিখছেন তা নোট করুন; শুধু দেখে যাওয়ার চেয়ে কাজের প্রক্রিয়া লিখে যাচাই করা অনেক বেশি কার্যকর।",
    challengeScenarioEn:
      "You are asked to take over a recurring weekly report in week 3, with sparse documentation.",
    challengeScenarioBn:
      "তৃতীয় সপ্তাহে পর্যাপ্ত ডকুমেন্টেশন ছাড়াই আপনাকে একটি সাপ্তাহিক রিপোর্টের দায়িত্ব নিতে বলা হলো।",
    challengeDeliverableEn:
      "Outline your first-90-day learning loop: 5 smart questions to ask the previous owner + a 1-page SOP you will draft and verify.",
    challengeDeliverableBn:
      "পূর্ববর্তী দায়িত্বপ্রাপ্তকে করার মতো ৫টি বুদ্ধিদীপ্ত প্রশ্ন এবং যাচাইয়ের জন্য ১ পাতার একটি এসওপি (SOP) কাঠামো লিখুন।",
    challengeReflectionEn:
      "How do you prove you actually understood the process rather than blindly copying last week's template?",
    challengeReflectionBn:
      "আগের সপ্তাহের টেমপ্লেট অন্ধভাবে কপি না করে আপনি যে প্রক্রিয়াটি বুঝেছেন তা কীভাবে প্রমাণ করবেন?",
  },
  "mid-career-data-ai": {
    assessmentPromptEn:
      "You have 5+ years in operations, finance, or sales and are transitioning into Data/AI. Explain one domain problem from your prior career that data analysis could solve—and what data quality issue might mislead a junior analyst.",
    assessmentPromptBn:
      "অপারেশনস, ফাইন্যান্স বা সেলসে আপনার ৫+ বছরের অভিজ্ঞতা আছে এবং আপনি ডেটা/এআই-তে রূপান্তর হচ্ছেন। আপনার আগের ক্ষেত্রের একটি সমস্যা লিখুন যা ডেটা বিশ্লেষণে সমাধান সম্ভব—এবং কোন ডেটা-কোয়ালিটি সমস্যা একজন জুনিয়র অ্যানালিস্টকে বিভ্রান্ত করতে পারে?",
    evaluationCriteriaEn: [
      "Integration of prior domain expertise with data thinking",
      "Recognition of real-world data quality / bias traps",
      "Decision-oriented analytical framing",
    ],
    evaluationCriteriaBn: [
      "পূর্ববর্তী কর্মঅভিজ্ঞতার সাথে ডেটা বিশ্লেষণের সমন্বয়",
      "বাস্তব ডেটার ত্রুটি বা পক্ষপাত শনাক্তকরণ",
      "ব্যবসায়িক সিদ্ধান্তমুখী বিশ্লেষণ",
    ],
    learningGuidanceEn: "Your domain judgment is your unfair advantage—combine it with SQL/analytics and critical data questioning.",
    learningGuidanceBn: "আপনার পূর্বের পেশাগত অভিজ্ঞতাই আপনার সবচেয়ে বড় শক্তি—এর সাথে ডেটা বিশ্লেষণ ও সঠিক প্রশ্ন করার দক্ষতা যুক্ত করুন।",
    challengeScenarioEn:
      "You need to explain a data metric (e.g., churn or conversion bias) to non-technical leadership.",
    challengeScenarioBn:
      "নন-টেকনিক্যাল নেতৃত্বকে একটি ডেটা মেট্রিক (যেমন: গ্রাহক হারানো বা কনভার্শন বায়াস) সহজভাবে বোঝাতে হবে।",
    challengeDeliverableEn:
      "Write a plain-language explanation connecting a technical metric to a real business decision, including one caveat.",
    challengeDeliverableBn:
      "একটি সীমাবদ্ধতাসহ টেকনিক্যাল মেট্রিককে বাস্তব ব্যবসায়িক সিদ্ধান্তের সাথে যুক্ত করে সহজ ভাষায় ব্যাখ্যা লিখুন।",
    challengeReflectionEn:
      "How does your prior domain experience give you an edge over pure tool-focused learners?",
    challengeReflectionBn:
      "শুধু টুল-শেখা শিক্ষার্থীদের তুলনায় আপনার পূর্ব অভিজ্ঞতা কীভাবে আপনাকে এগিয়ে রাখে?",
  },
  "women-returning-work": {
    assessmentPromptEn:
      "After a career break, you want to demonstrate up-to-date workplace readiness. Outline a realistic 14-day skill-refresh sprint (60 min/day) tied to one concrete work sample.",
    assessmentPromptBn:
      "ক্যারিয়ার বিরতির পর আপনি বর্তমান কর্মক্ষেত্রের উপযোগী প্রস্তুতি প্রমাণ করতে চান। ১টি বাস্তব কাজের নমুনার সাথে যুক্ত করে দৈনিক ৬০ মিনিটের ১৪ দিনের একটি বাস্তবসম্মত দক্ষতা-নবায়ন পরিকল্পনা লিখুন।",
    evaluationCriteriaEn: [
      "Realistic, sustainable daily learning cadence",
      "Focus on tangible work-sample proof",
      "Confident framing of transferable judgment",
    ],
    evaluationCriteriaBn: [
      "বাস্তবসম্মত ও টেকসই দৈনিক অনুশীলন পরিকল্পনা",
      "দৃশ্যমান কাজের নমুনা তৈরির ওপর গুরুত্ব",
      "পূর্ব অভিজ্ঞতা ও সিদ্ধান্ত ক্ষমতার আত্মবিশ্বাসী উপস্থাপন",
    ],
    learningGuidanceEn: "Employers respond to current proof of execution—pair one refreshed workflow with your prior maturity and reliability.",
    learningGuidanceBn: "সাম্প্রতিক কাজের একটি বাস্তব প্রমাণ এবং আপনার পূর্ব অভিজ্ঞতার পরিপক্বতা একসাথে উপস্থাপন করুন।",
    challengeScenarioEn:
      "An interviewer asks about your career gap and whether your skills are current.",
    challengeScenarioBn:
      "ইন্টারভিউতে আপনার ক্যারিয়ার বিরতি এবং বর্তমান দক্ষতার প্রাসঙ্গিকতা নিয়ে প্রশ্ন করা হলো।",
    challengeDeliverableEn:
      "Write a confident, forward-looking 4-sentence response highlighting transferable judgment + one recent practical artifact.",
    challengeDeliverableBn:
      "পূর্বের প্রাসঙ্গিক অভিজ্ঞতা ও সাম্প্রতিক একটি কাজের নমুনা উল্লেখ করে ৪ বাক্যের আত্মবিশ্বাসী ও ইতিবাচক উত্তর লিখুন।",
    challengeReflectionEn:
      "Which outdated self-doubt can you replace with concrete evidence of your current capability?",
    challengeReflectionBn:
      "নিজের সম্পর্কে কোন পুরনো সংশয়টি সাম্প্রতিক কাজের প্রমাণের মাধ্যমে দূর করতে পারেন?",
  },
  "automation-reskilling": {
    assessmentPromptEn:
      "Identify 2 routine parts of a traditional role that AI/automation handles well, and 2 human-judgment capabilities (context, ethics, stakeholder trust) you will double down on.",
    assessmentPromptBn:
      "একটি প্রচলিত চাকরির ২টি রুটিন কাজ চিহ্নিত করুন যা এআই/অটোমেশন সহজেই করতে পারে, এবং মানুষের বিচারবুদ্ধিনির্ভর ২টি দক্ষতা (প্রসঙ্গ বোঝা, নৈতিকতা, বিশ্বাস তৈরি) লিখুন যেগুলোতে আপনি নিজেকে আরও শক্তিশালী করবেন।",
    evaluationCriteriaEn: [
      "Clear distinction between automatable tasks and human judgment",
      "Realistic reskilling direction",
      "Accountability awareness",
    ],
    evaluationCriteriaBn: [
      "অটোমেশনযোগ্য কাজ ও মানবিক বিচারবুদ্ধির স্পষ্ট পার্থক্য",
      "বাস্তবসম্মত রিস্কিলিং দিকনির্দেশনা",
      "দায়বদ্ধতা সম্পর্কে সচেতনতা",
    ],
    learningGuidanceEn: "Do not compete with automation on speed; build capability in exception handling, context, and trust.",
    learningGuidanceBn: "গতির দিক থেকে অটোমেশনের সাথে প্রতিযোগিতা না করে ব্যতিক্রমী পরিস্থিতি সামলানো ও বিশ্বাসযোগ্যতায় দক্ষতা বাড়ান।",
    challengeScenarioEn:
      "An automated tool flags an edge case customer/operational issue that contradicts company policy.",
    challengeScenarioBn:
      "একটি অটোমেটেড টুল এমন একটি ব্যতিক্রমী গ্রাহক বা অপারেশনাল সিদ্ধান্ত দেখিয়েছে যা প্রতিষ্ঠানের নীতির সাথে সাংঘর্ষিক।",
    challengeDeliverableEn:
      "Explain how you would override or audit the automated decision using contextual human judgment.",
    challengeDeliverableBn:
      "বাস্তব পরিস্থিতি বিবেচনায় নিয়ে কীভাবে অটোমেটেড সিদ্ধান্তটি যাচাই বা সংশোধন করবেন তা লিখুন।",
    challengeReflectionEn:
      "Where is human accountability irreplaceable in your target field?",
    challengeReflectionBn:
      "আপনার পছন্দের ক্ষেত্রে মানুষের দায়বদ্ধতা কোথায় অপরিহার্য?",
  },

  // App 5: Creative Development (1)
  "student-entrepreneur-prototypes": {
    assessmentPromptEn:
      "Identify a specific everyday friction faced by students or young professionals in Bangladesh. Propose 2 distinct solution concepts (not just 'build an app'), and design a 48-hour zero-budget test for one.",
    assessmentPromptBn:
      "বাংলাদেশের শিক্ষার্থী বা তরুণ পেশাজীবীদের প্রতিদিনের একটি সুনির্দিষ্ট সমস্যা চিহ্নিত করুন। শুধু 'একটি অ্যাপ বানাব' না বলে ২টি ভিন্ন সমাধানের ধারণা দিন এবং ১টি ধারণা ৪৮ ঘণ্টায় শূন্য-বাজেটে কীভাবে পরীক্ষা করবেন তা লিখুন।",
    evaluationCriteriaEn: [
      "Specificity of local problem discovery",
      "Divergent exploration (two genuinely distinct concepts)",
      "Low-cost 48-hour prototype validation test",
    ],
    evaluationCriteriaBn: [
      "স্থানীয় সমস্যার সুনির্দিষ্ট চিহ্নিতকরণ",
      "দুটি ভিন্ন ও মৌলিক সমাধানের অন্বেষণ",
      "৪৮ ঘণ্টার স্বল্প-ব্যয়ে প্রোটোটাইপ পরীক্ষার পরিকল্পনা",
    ],
    learningGuidanceEn: "Never build code before testing demand. Use paper, WhatsApp, or manual concierge workflows first.",
    learningGuidanceBn: "চাহিদা যাচাই না করে কোড লিখবেন না; শুরুতে কাগজ, হোয়াটসঅ্যাপ বা ম্যানুয়াল প্রক্রিয়ায় পরীক্ষা করুন।",
    challengeScenarioEn:
      "Your campus startup team has an idea, but you haven't tested whether 5 real users will actually change their behavior or pay.",
    challengeScenarioBn:
      "আপনার ক্যাম্পাস স্টার্টআপ দলের একটি ধারণা আছে, কিন্তু ৫ জন বাস্তব ব্যবহারকারী সেটি গ্রহণ করবে কি না তা এখনো পরীক্ষা করা হয়নি।",
    challengeDeliverableEn:
      "State your riskiest assumption, describe a tangible low-cost prototype (cardboard, WhatsApp, or paper workflow), and define what result proves you wrong.",
    challengeDeliverableBn:
      "সবচেয়ে ঝুঁকিপূর্ণ অনুমানটি লিখুন, স্বল্প-ব্যয়ের একটি প্রোটোটাইপ বর্ণনা করুন এবং কোন ফলাফলে আপনার ধারণা ভুল প্রমাণিত হবে তা উল্লেখ করুন।",
    challengeReflectionEn:
      "Explicitly separate which parts of this concept are 100% your original thinking vs. AI-assisted brainstorming.",
    challengeReflectionBn:
      "এই ধারণার কোন অংশগুলো শতভাগ আপনার নিজের মৌলিক চিন্তা এবং কোন অংশে এআই সহায়তা নিয়েছেন তা আলাদাভাবে লিখুন।",
  },
};
