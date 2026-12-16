/**
 * OBHASH Localization Dictionary
 * Default language: English ('en')
 * Prepared for Bangla ('bn') extension without interface refactoring.
 */

export type SupportedLanguage = "en" | "bn";

export const dictionaries = {
  en: {
    brand: {
      name: "OBHASH",
      tagline: "Human-Centered Intelligence",
      philosophy: "AI should help people become more capable, not more dependent.",
      audience: "Empowering 18–30 year olds through guided capability development.",
    },
    nav: {
      philosophy: "Philosophy",
      approach: "Approach",
      capabilities: "Capabilities",
      journey: "Journey",
      signIn: "Sign In",
      getStarted: "Get Started",
      dashboard: "Dashboard",
      settings: "Settings",
      signOut: "Sign Out",
      overview: "Overview",
      myJourney: "My Journey",
      growthProfile: "Growth Profile",
      portfolio: "Portfolio",
    },
    landing: {
      hero: {
        headline: "Become more capable. Not more dependent.",
        subheadline:
          "An AI-powered personal growth platform that helps you strengthen your thinking, creativity, curiosity, and independence.",
        primaryCta: "Get Started",
        secondaryCta: "Explore OBHASH",
      },
      problem: {
        badge: "The Challenge",
        title: "The Risk of Cognitive Outsourcing",
        description:
          "As AI systems become more capable, the temptation to outsource judgment, creativity, and problem-solving increases. When we rely on AI to think for us, our own cognitive muscles risk weakening over time.",
        highlight: "OBHASH is designed to reverse this trend.",
      },
      approach: {
        badge: "Our Philosophy",
        title: "Human-Centered Intelligence in Practice",
        description:
          "OBHASH does not do your work for you. Instead, it acts as a structured guide—challenging your assumptions, encouraging deep reflection, and measuring your independent capability.",
        pillars: [
          {
            title: "Guided Development",
            desc: "Structured frameworks that prompt your own reasoning rather than handing you quick answers.",
          },
          {
            title: "Independent Thinking",
            desc: "Safe spaces to grapple with ambiguity and articulate distinct perspectives.",
          },
          {
            title: "Practical Challenges",
            desc: "Real-world micro-challenges that test and expand your mental range.",
          },
          {
            title: "Active Reflection",
            desc: "Disciplined self-examination that consolidates learning into lasting habits.",
          },
          {
            title: "Demonstrated Growth",
            desc: "Objective capability progression based on your own demonstrated thinking.",
          },
        ],
      },
      capabilities: {
        badge: "Focus Areas",
        title: "Three Foundational Human Capabilities",
        description: "Initial capability development prioritizes three essential cognitive domains:",
        items: [
          {
            slug: "critical-thinking",
            name: "Critical Thinking",
            desc: "Evaluating arguments, discerning evidence, identifying cognitive biases, and formulating sound judgments.",
          },
          {
            slug: "creative-problem-solving",
            name: "Creative Problem-Solving",
            desc: "Divergent thinking, synthesizing novel connections, framing unstructured challenges, and prototyping inventive solutions.",
          },
          {
            slug: "curiosity",
            name: "Curiosity",
            desc: "Active inquiry, exploratory questioning, cross-disciplinary exploration, and continuous drive for discovery.",
          },
        ],
      },
      journey: {
        badge: "The Method",
        title: "How OBHASH Works",
        subtitle: "A progressive seven-stage personal development journey.",
        stages: [
          { stage: "01", name: "Assess", desc: "Discover your baseline strengths and growth frontiers." },
          { stage: "02", name: "Explore", desc: "Engage with core concepts and multi-disciplinary contexts." },
          { stage: "03", name: "Guide", desc: "Collaborate with an AI coach focused on inquiry over answers." },
          { stage: "04", name: "Create", desc: "Tackle open-ended challenges requiring original thought." },
          { stage: "05", name: "Reflect", desc: "Articulate your process, decisions, and lessons learned." },
          { stage: "06", name: "Demonstrate", desc: "Apply capabilities independently without AI scaffolding." },
          { stage: "07", name: "Track", desc: "Monitor genuine human growth in your personal portfolio." },
        ],
      },
      closing: {
        headline: "Your growth should be your own.",
        subheadline: "Join a platform dedicated to human agency and cognitive independence.",
        cta: "Start Your Journey",
      },
    },
    auth: {
      loginTitle: "Sign in to OBHASH",
      loginSubtitle: "Continue your human capability journey",
      signupTitle: "Create your account",
      signupSubtitle: "Begin strengthening your thinking and creativity",
      forgotTitle: "Recover your password",
      forgotSubtitle: "Enter your email address to receive reset instructions",
      resetTitle: "Set new password",
      resetSubtitle: "Enter a strong, secure password for your account",
      emailLabel: "Email address",
      passwordLabel: "Password",
      confirmPasswordLabel: "Confirm password",
      displayNameLabel: "Preferred Name",
      signInButton: "Sign In",
      signUpButton: "Create Account",
      sendResetLink: "Send Reset Link",
      updatePassword: "Save New Password",
      alreadyHaveAccount: "Already have an account?",
      dontHaveAccount: "Don't have an account?",
      forgotPasswordLink: "Forgot your password?",
      backToLogin: "Back to Sign In",
      passwordMinLength: "At least 8 characters",
      passwordMismatch: "Passwords do not match",
      invalidEmail: "Please enter a valid email address",
    },
    onboarding: {
      stepOf: "Step {current} of {total}",
      step1: {
        title: "Welcome to OBHASH",
        body: "This is a space to discover what you're capable of becoming. We believe that technology should empower human intelligence, not replace it. Here, AI serves as your guide—challenging your thinking, expanding your curiosity, and helping you achieve genuine intellectual independence.",
        cta: "Begin Exploration",
      },
      step2: {
        title: "Personal Introduction",
        subtitle: "How would you like to be addressed in OBHASH?",
        nameLabel: "Preferred Name",
        namePlaceholder: "e.g., Alex",
        bioLabel: "Short Bio (Optional)",
        bioPlaceholder: "A brief sentence about who you are and what excites you...",
        cta: "Continue",
      },
      step3: {
        title: "Explore Your Interests",
        subtitle: "Select the areas you are most curious about exploring (choose one or more).",
        cta: "Continue",
      },
      step4: {
        title: "Growth Intentions",
        subtitle: "What would you most like to become better at?",
        customLabel: "Other goal or focus (optional)",
        customPlaceholder: "Tell us in your own words...",
        cta: "Review & Finish",
      },
      step5: {
        title: "You Are Ready",
        body: "Your journey begins with understanding yourself, challenging your thinking, and discovering what you can become.",
        cta: "Enter OBHASH",
      },
      back: "Back",
      continue: "Continue",
    },
    dashboard: {
      greeting: "Welcome back, {name}",
      tagline: "Every step toward greater independence begins with curiosity.",
      assessmentPromptTitle: "Discover your current capabilities",
      assessmentPromptDesc: "Start by understanding how you currently think, explore, and solve problems through our baseline evaluation.",
      assessmentCta: "Begin Your Assessment",
      capabilitiesTitle: "Core Capabilities",
      capabilitiesDesc: "Your targeted areas of human development.",
      journeyTitle: "Your Development Journey",
      journeyDesc: "The seven progressive stages of capability cultivation.",
      statusBadge: "Phase 2 Active",
      comingSoon: "Coming in Phase 3",
      comingSoonDesc: "The Capability Assessment Engine will be activated in Phase 3. Your profile is ready.",
    },
    settings: {
      title: "Account & Profile Settings",
      subtitle: "Manage your personal information and learning preferences.",
      profileSection: "Profile Information",
      preferencesSection: "Growth Preferences",
      saveChanges: "Save Changes",
      savedSuccess: "Profile updated successfully.",
      signOut: "Sign Out",
      languageLabel: "Interface Language",
    },
  },
  bn: {
    brand: {
      name: "OBHASH",
      tagline: "মানব-কেন্দ্রিক বুদ্ধিমত্তা",
      philosophy: "এআই মানুষকে আরও দক্ষ করবে, নির্ভরশীল নয়।",
      audience: "১৮-৩০ বছর বয়সীদের সক্ষমতা বিকাশে সহায়তা।",
    },
    nav: {
      philosophy: "দর্শন",
      approach: "পদ্ধতি",
      capabilities: "দক্ষতা",
      journey: "যাত্রা",
      signIn: "সাইন ইন",
      getStarted: "শুরু করুন",
      dashboard: "ড্যাশবোর্ড",
      settings: "সেটিংস",
      signOut: "সাইন আউট",
      overview: "সারসংক্ষেপ",
      myJourney: "আমার যাত্রা",
      growthProfile: "গ্রোথ প্রোফাইল",
      portfolio: "পোর্টফোলিও",
    },
    landing: {
      hero: {
        headline: "আরও সক্ষম হন। নির্ভরশীল নয়।",
        subheadline:
          "একটি এআই-চালিত ব্যক্তিগত বিকাশ প্ল্যাটফর্ম যা আপনার চিন্তাভাবনা, সৃজনশীলতা, কৌতূহল এবং স্বাধীনতাকে শক্তিশালী করতে সহায়তা করে।",
        primaryCta: "শুরু করুন",
        secondaryCta: "বিস্তারিত জানুন",
      },
      problem: {
        badge: "চ্যালেঞ্জ",
        title: "চিন্তাশক্তি আউটসোর্সিংয়ের ঝুঁকি",
        description:
          "এআই যত শক্তিশালী হচ্ছে, নিজের চিন্তাভাবনা এবং সিদ্ধান্ত গ্রহণের কাজ এআই-এর কাছে সমর্পণ করার প্রবণতা তত বাড়ছে।",
        highlight: "OBHASH এই প্রবণতা বদলাতে তৈরি।",
      },
      approach: {
        badge: "আমাদের দর্শন",
        title: "বাস্তবে মানব-কেন্দ্রিক বুদ্ধিমত্তা",
        description: "OBHASH আপনার কাজ নিজে করে দেয় না; বরং এটি আপনাকে নিজের চিন্তার গভীরতা বাড়াতে সাহায্য করে।",
        pillars: [
          {
            title: "নির্দেশিত বিকাশ",
            desc: "সরাসরি উত্তর না দিয়ে আপনার নিজের যুক্তি ও চিন্তাভাবনাকে জাগ্রত করে।",
          },
          {
            title: "স্বাধীন চিন্তা",
            desc: "অস্পষ্ট পরিস্থিতি বিশ্লেষণ করে নিজের স্বতন্ত্র মতামত গঠনের নিরাপদ ক্ষেত্র।",
          },
          {
            title: "বাস্তব চ্যালেঞ্জ",
            desc: "বাস্তবসম্মত মাইক্রো-চ্যালেঞ্জ যা আপনার মানসিক দক্ষতা পরীক্ষা ও প্রসারিত করে।",
          },
          {
            title: "সক্রিয় আত্ম-পর্যালোচনা",
            desc: "নিয়মিত আত্ম-বিশ্লেষণ যা শেখাকে স্থায়ী অভ্যাসে রূপান্তরিত করে।",
          },
          {
            title: "প্রমাণিত অগ্রগতি",
            desc: "আপনার নিজের প্রদর্শিত চিন্তার ওপর ভিত্তি করে দক্ষতার বস্তুনিষ্ঠ পরিমাপ।",
          },
        ],
      },
      capabilities: {
        badge: "মূল ক্ষেত্র",
        title: "তিনটি মৌলিক মানবিক সক্ষমতা",
        description: "প্রাথমিক পর্যায়ে তিনটি মূল ক্ষেত্রে সক্ষমতা বিকাশ করা হবে:",
        items: [
          {
            title: "সমালোচনামূলক চিন্তা",
            desc: "যুক্তি বিশ্লেষণ, প্রমাণ যাচাই এবং পক্ষপাত শনাক্তকরণ।",
          },
          {
            title: "সৃজনশীল সমস্যা সমাধান",
            desc: "মৌলিক ধারণা তৈরি, বিকল্প অন্বেষণ এবং প্রোটোটাইপ নির্মাণ।",
          },
          {
            title: "কৌতূহল ও আজীবন শিক্ষা",
            desc: "সক্রিয় অনুসন্ধান, প্রশ্ন করার অভ্যাস এবং স্বাধীন জ্ঞান অর্জন।",
          },
        ],
      },
      journey: {
        badge: "পদ্ধতি",
        title: "OBHASH যেভাবে কাজ করে",
        subtitle: "সাত ধাপের একটি ধারাবাহিক ব্যক্তিগত বিকাশ যাত্রা।",
        stages: [
          { title: "মূল্যায়ন", desc: "বর্তমান সক্ষমতার ভিত্তি নির্ণয়।" },
          { title: "অন্বেষণ", desc: "বিভিন্ন ক্ষেত্রে নতুন ধারণা যাচাই।" },
          { title: "সহায়তা", desc: "এআই সহায়কের সাথে যুক্তি অনুশীলন।" },
          { title: "নির্মাণ", desc: "স্বাধীনভাবে বাস্তব সমস্যার সমাধান।" },
          { title: "পর্যালোচনা", desc: "সিদ্ধান্ত ও সীমাবদ্ধতা বিশ্লেষণ।" },
          { title: "প্রদর্শন", desc: "এআই ছাড়া স্বাধীন দক্ষতা প্রমাণ।" },
          { title: "পোর্টফোলিও", desc: "প্রমাণসহ অগ্রগতি সংরক্ষণ।" },
        ],
      },
      closing: {
        headline: "আপনার বিকাশ আপনার নিজস্ব হওয়া উচিত।",
        subheadline: "মানুষের নিজস্ব সক্ষমতা বৃদ্ধির যাত্রায় যোগ দিন।",
        cta: "আপনার যাত্রা শুরু করুন",
      },
    },
    auth: {
      loginTitle: "সাইন ইন করুন",
      loginSubtitle: "আপনার বিকাশের যাত্রা অব্যাহত রাখুন",
      signupTitle: "অ্যাকাউন্ট তৈরি করুন",
      signupSubtitle: "নিজের চিন্তাশক্তি এবং সৃজনশীলতা শক্তিশালী করুন",
      forgotTitle: "পাসওয়ার্ড পুনরুদ্ধার",
      forgotSubtitle: "রিসেট নির্দেশনা পেতে আপনার ইমেল লিখুন",
      resetTitle: "নতুন পাসওয়ার্ড দিন",
      resetSubtitle: "আপনার অ্যাকাউন্টের জন্য একটি সুরক্ষিত পাসওয়ার্ড দিন",
      emailLabel: "ইমেল ঠিকানা",
      passwordLabel: "পাসওয়ার্ড",
      confirmPasswordLabel: "পাসওয়ার্ড নিশ্চিত করুন",
      displayNameLabel: "পছন্দের নাম",
      signInButton: "সাইন ইন",
      signUpButton: "অ্যাকাউন্ট তৈরি করুন",
      sendResetLink: "রিসেট লিংক পাঠান",
      updatePassword: "নতুন পাসওয়ার্ড সংরক্ষণ করুন",
      alreadyHaveAccount: "ইতিমধ্যে অ্যাকাউন্ট আছে?",
      dontHaveAccount: "অ্যাকাউন্ট নেই?",
      forgotPasswordLink: "পাসওয়ার্ড ভুলে গেছেন?",
      backToLogin: "সাইন ইন-এ ফিরে যান",
      passwordMinLength: "কমপক্ষে ৮টি অক্ষর",
      passwordMismatch: "পাসওয়ার্ড মিলছে না",
      invalidEmail: "সঠিক ইমেল ঠিকানা লিখুন",
    },
    onboarding: {
      stepOf: "ধাপ {current} / {total}",
      step1: {
        title: "OBHASH-এ স্বাগতম",
        body: "এটি আপনার সম্ভাব্য সক্ষমতা আবিষ্কারের জায়গা। প্রযুক্তি মানুষের বুদ্ধিমত্তাকে প্রতিস্থাপন না করে সহায়তা করবে।",
        cta: "শুরু করুন",
      },
      step2: {
        title: "ব্যক্তিগত পরিচয়",
        subtitle: "OBHASH-এ আপনাকে কোন নামে সম্বোধন করা হবে?",
        nameLabel: "পছন্দের নাম",
        namePlaceholder: "উদাঃ আসিফ",
        bioLabel: "সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)",
        bioPlaceholder: "নিজের সম্পর্কে সংক্ষেপে লিখুন...",
        cta: "পরবর্তী",
      },
      step3: {
        title: "আপনার আগ্রহ",
        subtitle: "যে ক্ষেত্রগুলোতে আপনি অন্বেষণ করতে আগ্রহী সেগুলো নির্বাচন করুন।",
        cta: "পরবর্তী",
      },
      step4: {
        title: "বিকাশের লক্ষ্য",
        subtitle: "কোন ক্ষেত্রে আপনি সবচেয়ে বেশি উন্নতি করতে চান?",
        customLabel: "অন্যান্য লক্ষ্য (ঐচ্ছিক)",
        customPlaceholder: "নিজের ভাষায় লিখুন...",
        cta: "পর্যালোচনা ও সমাপ্তি",
      },
      step5: {
        title: "আপনি প্রস্তুত",
        body: "নিজেকে বোঝা এবং চিন্তাভাবনাকে চ্যালেঞ্জ করার মাধ্যমে আপনার যাত্রা শুরু হচ্ছে।",
        cta: "OBHASH-এ প্রবেশ করুন",
      },
      back: "পেছনে",
      continue: "পরবর্তী",
    },
    dashboard: {
      greeting: "স্বাগতম, {name}",
      tagline: "আত্মনির্ভরতার প্রতিটি পদক্ষেপ কৌতূহলের মধ্য দিয়েই শুরু হয়।",
      assessmentPromptTitle: "বর্তমান সক্ষমতা পরিমাপ করুন",
      assessmentPromptDesc: "আপনি বর্তমানে কীভাবে চিন্তা করেন ও সমস্যা সমাধান করেন তা জেনে নিন।",
      assessmentCta: "মূল্যায়ন শুরু করুন",
      capabilitiesTitle: "মূল সক্ষমতাসমূহ",
      capabilitiesDesc: "আপনার মানব সক্ষমতা বিকাশের ক্ষেত্রসমূহ।",
      journeyTitle: "আপনার বিকাশ যাত্রা",
      journeyDesc: "সাত ধাপের একটি ধারাবাহিক প্রক্রিয়া।",
      statusBadge: "ফেজ ২ সক্রিয়",
      comingSoon: "ফেজ ৩-এ আসছে",
      comingSoonDesc: "ক্যাপাবিলিটি অ্যাসেসমেন্ট ইঞ্জিন ফেজ ৩-এ সক্রিয় হবে। আপনার প্রোফাইল প্রস্তুত।",
    },
    settings: {
      title: "অ্যাকাউন্ট ও প্রোফাইল সেটিংস",
      subtitle: "আপনার ব্যক্তিগত তথ্য এবং পছন্দসমূহ পরিচালনা করুন।",
      profileSection: "প্রোফাইল তথ্য",
      preferencesSection: "বিকাশের পছন্দসমূহ",
      saveChanges: "সংরক্ষণ করুন",
      savedSuccess: "প্রোফাইল সফলভাবে আপডেট হয়েছে।",
      signOut: "সাইন আউট",
      languageLabel: "ভাষা নির্বাচন",
    },
  },
};

export function getDictionary(lang: SupportedLanguage = "en") {
  return dictionaries[lang] || dictionaries.en;
}
