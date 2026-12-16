"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/context";
import { resetLocalDemoSessionAction } from "@/apps/actions";

const PILOT_TASKS = [
  {
    appSlug: "career-readiness",
    nicheId: "technical-interview-prep",
    appEn: "01. Career Readiness",
    appBn: "০১. ক্যারিয়ার প্রস্তুতি",
    taskEn: "Complete the Technical Interview Prep diagnostic (Independent mode), review feedback, and view your Portfolio.",
    taskBn: "টেকনিক্যাল ইন্টারভিউ প্রস্তুতি মূল্যায়ন (স্বাধীন মোড) সম্পন্ন করুন, ফিডব্যাক দেখুন এবং পোর্টফোলিও যাচাই করুন।",
  },
  {
    appSlug: "personal-development",
    nicheId: "spoken-english-interviews",
    appEn: "02. Personal Development",
    appBn: "০২. ব্যক্তিগত বিকাশ",
    taskEn: "Draft 4 spoken interview anchors, complete the reflection prompt, and verify your private reflection record.",
    taskBn: "ইন্টারভিউয়ের জন্য ৪টি মূল পয়েন্ট তৈরি করুন, আত্ম-পর্যালোচনা সম্পন্ন করুন এবং রেকর্ড যাচাই করুন।",
  },
  {
    appSlug: "critical-thinking",
    nicheId: "bcs-preliminary-reasoning",
    appEn: "03. Critical Thinking",
    appBn: "০৩. সমালোচনামূলক চিন্তা",
    taskEn: "Solve the BCS reasoning fallacy prompt, explain your steps, and compare Independent vs. AI-Assisted status.",
    taskBn: "বিসিএস যুক্তি-ত্রুটির প্রশ্ন সমাধান করুন, ধাপগুলো ব্যাখ্যা করুন এবং স্বাধীন বনাম এআই-সহায়ক অবস্থা দেখুন।",
  },
  {
    appSlug: "lifelong-learning",
    nicheId: "mid-career-data-ai",
    appEn: "04. Lifelong Learning",
    appBn: "০৪. আজীবন শিক্ষা",
    taskEn: "Complete the Data/AI reskilling diagnostic and log a Closed-Book Retention Check.",
    taskBn: "ডেটা/এআই রিস্কিলিং মূল্যায়ন সম্পন্ন করুন এবং একটি বই-বন্ধ রিটেনশন চেক সংরক্ষণ করুন।",
  },
  {
    appSlug: "creative-development",
    nicheId: "student-entrepreneur-prototypes",
    appEn: "05. Creative Development",
    appBn: "০৫. সৃজনশীল বিকাশ",
    taskEn: "Frame a local 48-hour prototype test and log a Prototype v2 Iteration separating human vs. AI ideas.",
    taskBn: "৪৮ ঘণ্টার একটি স্থানীয় প্রোটোটাইপ পরীক্ষা তৈরি করুন এবং মানবিক বনাম এআই ধারণা আলাদা করে v2 ইটারেশন লগ করুন।",
  },
];

export function PilotGuideClient() {
  const { lang } = useLanguage();
  const [participantCode, setParticipantCode] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [testedApp, setTestedApp] = useState("career-readiness");
  const [understoodPromise, setUnderstoodPromise] = useState("yes");
  const [distinguishedAI, setDistinguishedAI] = useState("yes");
  const [feedbackNotes, setFeedbackNotes] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleResetSession = async () => {
    setResetMessage(null);
    const res = await resetLocalDemoSessionAction();
    setResetMessage(
      res.success
        ? lang === "bn"
          ? "পাইলট সেশন পরিষ্কার করা হয়েছে।"
          : "Local pilot session cleared for the next participant."
        : res.error
    );
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!participantCode.trim()) {
      setSubmitError(
        lang === "bn"
          ? "অনুগ্রহ করে অংশগ্রহণকারী কোড (যেমন: P01) লিখুন।"
          : "Please enter a pseudonymous participant code (e.g., P01)."
      );
      return;
    }
    if (!consentGiven) {
      setSubmitError(
        lang === "bn"
          ? "মতামত জমা দেওয়ার আগে স্বেচ্ছামূলক সম্মতি নিশ্চিত করুন।"
          : "Please confirm voluntary informed consent before recording pilot feedback."
      );
      return;
    }
    if (!feedbackNotes.trim()) {
      setSubmitError(
        lang === "bn"
          ? "অনুগ্রহ করে আপনার সংক্ষিপ্ত অভিজ্ঞতা বা মতামত লিখুন।"
          : "Please share brief feedback on clarity, usefulness, or friction."
      );
      return;
    }

    try {
      const existingRaw = localStorage.getItem("obhash_pilot_feedback_logs");
      const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
      existing.unshift({
        participantCode: participantCode.trim().toUpperCase(),
        testedApp,
        language: lang,
        understoodPromise,
        distinguishedAI,
        feedbackNotes: feedbackNotes.trim(),
        recordedAt: new Date().toISOString(),
      });
      localStorage.setItem("obhash_pilot_feedback_logs", JSON.stringify(existing));
      setSubmitSuccess(
        lang === "bn"
          ? `অংশগ্রহণকারী ${participantCode.trim().toUpperCase()}-এর মতামত স্থানীয়ভাবে সংরক্ষিত হয়েছে।`
          : `Feedback recorded locally for participant ${participantCode.trim().toUpperCase()}.`
      );
      setFeedbackNotes("");
    } catch {
      setSubmitError("Unable to store pilot feedback locally.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#302F2A] bg-white dark:bg-[#1B1B18] p-6 sm:p-8 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F5257] dark:text-teal-300">
              {lang === "bn"
                ? "OBHASH v2.0.0 • নিয়ন্ত্রিত স্থানীয় ব্যবহারকারী পাইলট"
                : "OBHASH v2.0.0 • Controlled Local User Pilot"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
              {lang === "bn"
                ? "পাইলট অংশগ্রহণকারী নির্দেশিকা ও মতামত"
                : "Pilot Participant Guide & Feedback"}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
              {lang === "bn"
                ? "OBHASH আপনার হয়ে কাজ করে না; বরং স্বাধীন চিন্তা ও দক্ষতা বাড়াতে সাহায্য করে। এই স্থানীয় পাইলটে এআই মূল্যায়ন সিমুলেটেড এবং কোনো ব্যক্তিগত তথ্য বা পাসওয়ার্ড সংগ্রহ করা হয় না।"
                : "OBHASH helps you strengthen independent human capability rather than outsourcing thinking to AI. In this local pilot, AI evaluation uses deterministic simulation and no personal details or passwords are collected."}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetSession}
              className="px-4 py-2 rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] hover:border-[#0F5257] text-xs font-bold"
            >
              {lang === "bn" ? "নতুন অংশগ্রহণকারীর জন্য সেশন রিসেট" : "Reset Session for Next Participant"}
            </button>
            {resetMessage && (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {resetMessage}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* 5 Pilot Tasks */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">
          {lang === "bn"
            ? "১. যেকোনো একটি অ্যাপ্লিকেশন নির্বাচন করে কাজ সম্পন্ন করুন"
            : "1. Choose an Application Pilot Task"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PILOT_TASKS.map((t) => (
            <div
              key={t.appSlug}
              className="rounded-2xl border border-[#E6E2D8] dark:border-[#302F2A] bg-white dark:bg-[#1B1B18] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                  {lang === "bn" ? t.appBn : t.appEn}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {lang === "bn" ? t.taskBn : t.taskEn}
                </p>
              </div>
              <Link
                href={`/apps/${t.appSlug}?niche=${t.nicheId}`}
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0F5257] hover:bg-[#0B3E42] dark:bg-teal-500 dark:text-zinc-950 text-white text-xs font-bold"
              >
                {lang === "bn" ? "টাস্ক শুরু করুন →" : "Start Pilot Task →"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Consent & Structured Feedback Form */}
      <form
        onSubmit={handleFeedbackSubmit}
        className="rounded-2xl border border-[#E6E2D8] dark:border-[#302F2A] bg-white dark:bg-[#1B1B18] p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">
            {lang === "bn"
              ? "২. স্বেচ্ছামূলক সম্মতি ও পাইলট মতামত"
              : "2. Voluntary Consent & Structured Feedback"}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {lang === "bn"
              ? "অংশগ্রহণ সম্পূর্ণ ঐচ্ছিক। আপনি যেকোনো সময় বিরতি নিতে বা অংশগ্রহণ বন্ধ করতে পারেন।"
              : "Participation is voluntary. You may stop at any time. Use only a participant code (no real name or email)."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="pilot-code"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
            >
              {lang === "bn" ? "অংশগ্রহণকারী কোড" : "Participant Code"}
            </label>
            <input
              id="pilot-code"
              type="text"
              value={participantCode}
              onChange={(e) => setParticipantCode(e.target.value)}
              placeholder="e.g. P01"
              className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="pilot-app"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
            >
              {lang === "bn" ? "পরীক্ষিত অ্যাপ্লিকেশন" : "Application Tested"}
            </label>
            <select
              id="pilot-app"
              value={testedApp}
              onChange={(e) => setTestedApp(e.target.value)}
              className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] px-3.5 py-2 text-sm"
            >
              {PILOT_TASKS.map((t) => (
                <option key={t.appSlug} value={t.appSlug}>
                  {lang === "bn" ? t.appBn : t.appEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label htmlFor="pilot-promise" className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              {lang === "bn"
                ? "OBHASH-এর মূল উদ্দেশ্য কি স্পষ্ট ছিল?"
                : "Was OBHASH's purpose clear?"}
            </label>
            <select
              id="pilot-promise"
              value={understoodPromise}
              onChange={(e) => setUnderstoodPromise(e.target.value)}
              className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] px-3 py-2"
            >
              <option value="yes">{lang === "bn" ? "হ্যাঁ, স্পষ্ট ছিল" : "Yes, clear"}</option>
              <option value="partial">{lang === "bn" ? "আংশিক স্পষ্ট" : "Partially clear"}</option>
              <option value="no">{lang === "bn" ? "অস্পষ্ট ছিল" : "Unclear"}</option>
            </select>
          </div>

          <div>
            <label htmlFor="pilot-indep" className="block font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              {lang === "bn"
                ? "স্বাধীন বনাম এআই-সহায়ক পার্থক্য বুঝতে পেরেছেন?"
                : "Could you distinguish Independent vs. AI-Assisted evidence?"}
            </label>
            <select
              id="pilot-indep"
              value={distinguishedAI}
              onChange={(e) => setDistinguishedAI(e.target.value)}
              className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] px-3 py-2"
            >
              <option value="yes">{lang === "bn" ? "হ্যাঁ" : "Yes"}</option>
              <option value="partial">{lang === "bn" ? "আংশিক" : "Somewhat"}</option>
              <option value="no">{lang === "bn" ? "না" : "No"}</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="pilot-notes"
            className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
          >
            {lang === "bn"
              ? "অভিজ্ঞতা, অসুবিধা এবং উন্নতির পরামর্শ"
              : "Observations, Friction & Suggestions"}
          </label>
          <textarea
            id="pilot-notes"
            rows={4}
            value={feedbackNotes}
            onChange={(e) => setFeedbackNotes(e.target.value)}
            placeholder={
              lang === "bn"
                ? "কোন ধাপটি সহজ বা কঠিন মনে হয়েছে তা লিখুন..."
                : "What worked well, where did you hesitate, and what would make this more useful?"
            }
            className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#302F2A] bg-[#FBF9F5] dark:bg-[#121210] p-3 text-sm"
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#0F5257]"
          />
          <span>
            {lang === "bn"
              ? "আমি স্বেচ্ছায় এই পাইলটে অংশগ্রহণ করছি এবং বুঝেছি যে কোনো ব্যক্তিগত পরিচয় ছাড়াই আমার মতামত পণ্য উন্নয়নে ব্যবহৃত হবে।"
              : "I participate voluntarily and consent to my anonymized feedback (by participant code only) being used to improve OBHASH."}
          </span>
        </label>

        {submitError && (
          <p role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">
            {submitError}
          </p>
        )}
        {submitSuccess && (
          <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {submitSuccess}
          </p>
        )}

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#0F5257] hover:bg-[#0B3E42] dark:bg-teal-500 dark:text-zinc-950 text-white text-xs font-bold"
        >
          {lang === "bn" ? "মতামত সংরক্ষণ করুন" : "Save Pilot Feedback"}
        </button>
      </form>
    </div>
  );
}
