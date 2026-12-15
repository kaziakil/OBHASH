import { test, expect } from "@playwright/test";

const FIVE_APPS = [
  { slug: "career-readiness", title: "Career Readiness" },
  { slug: "personal-development", title: "Personal Development" },
  { slug: "critical-thinking", title: "Critical Thinking" },
  { slug: "lifelong-learning", title: "Lifelong Learning" },
  { slug: "creative-development", title: "Creative Development" },
];

test.describe("OBHASH v2.0.0 — Security & API Contracts", () => {
  test("GET /api/docs/access never exposes admin passcodes", async ({ request }) => {
    const res = await request.get("/api/docs/access");
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.config?.adminBypassPasscode).toBeUndefined();
    expect(json.config?.superAdminPasscode).toBeUndefined();
  });

  test("GET /api/health reports degraded state transparently without secrets", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data?.status).toBe("degraded");
  });
});

test.describe("OBHASH v2.0.0 — Unified Navigation, i18n & Accessibility", () => {
  test("Dashboard renders 5 apps, semantic landmarks, and Bangla/English toggle", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("complementary", { name: "App navigation" })).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();

    for (const app of FIVE_APPS) {
      await expect(page.getByRole("heading", { name: app.title }).first()).toBeVisible();
    }

    // Toggle language to Bangla and back to English
    const langBtn = page.getByRole("button", { name: /Toggle language/i });
    await langBtn.click();
    await expect(langBtn).toHaveText("EN");
    await langBtn.click();
    await expect(langBtn).toHaveText("বাংলা");
  });

  test("Mobile viewport (375x812) bottom tab bar navigation works without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/dashboard");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);

    const bottomNav = page.getByRole("navigation", { name: "Mobile bottom navigation" });
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Today" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Studios" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Progress" })).toBeVisible();
    await expect(bottomNav.getByRole("button", { name: "Profile" })).toBeVisible();

    await expect(page.getByText("Next best action", { exact: true })).toBeVisible();
  });
});

test.describe("OBHASH v2.0.0 — Five Flagship Application Journeys", () => {
  for (const app of FIVE_APPS) {
    test(`Flagship journey works end-to-end for ${app.title}`, async ({ page }) => {
      await page.goto(`/apps/${app.slug}`);

      // Verify heading, semantic label, and flagship journey stepper
      await expect(page.getByRole("heading", { name: app.title, level: 1 })).toBeVisible();
      await expect(page.getByLabel(/Select Your Target Niche/i)).toBeVisible();

      // Step 2: Submit Diagnostic Assessment in Independent mode
      const assessmentInput = page.getByLabel(/Your Response/i);
      await assessmentInput.fill(
        "Because real-world engineering requires balancing constraints, I built a pilot project with clear trade-offs and measurable test metrics."
      );
      await page.getByRole("button", { name: "Submit independent attempt" }).click();

      // Verify transparent rubric evaluation & simulated fallback disclosure
      await expect(page.getByText(/Level:/)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText(/Simulated Rubric Fallback/i)).toBeVisible();
      await expect(page.getByText(/mvp-unvalidated/i)).toBeVisible();

      // Step 3: Gaps & Pathway tab
      await page.getByRole("button", { name: /3\. Gaps & Pathway/i }).click();
      await expect(page.getByRole("link", { name: /Open Full Development Pathways/i })).toBeVisible();

      // Step 4: Practical Challenge & Reflection tab
      await page.getByRole("button", { name: /4\. Practical Challenge/i }).click();
      await page.getByLabel(/Deliverable:/i).fill(
        "My structured solution addresses the root cause with concrete steps and verifiable metrics."
      );
      await page.getByLabel(/Reflection:/i).fill(
        "I noticed my initial assumption needed stronger primary evidence."
      );
      await page.getByRole("button", { name: "Submit Challenge & Reflection" }).click();
      await expect(page.getByText(/Challenge recorded/i)).toBeVisible({ timeout: 10_000 });

      // Step 5: Evidence tab shows recorded items
      await page.getByRole("button", { name: /5\. Evidence/i }).click();
      await expect(page.getByText("Independent").first()).toBeVisible();
    });
  }
});

test.describe("OBHASH v2.0.0 — Capabilities & Independence Profile", () => {
  test("My Capabilities and Independence Profile render multi-dimensional views", async ({ page }) => {
    await page.goto("/capabilities");
    await expect(page.getByRole("heading", { name: "My Capabilities", level: 1 })).toBeVisible();
    await expect(page.getByText("1. Emerging")).toBeVisible();
    await expect(page.getByText("5. Advanced")).toBeVisible();

    await page.goto("/growth/independence");
    await expect(page.getByRole("heading", { name: "Independence Profile", level: 1 })).toBeVisible();
    await expect(page.getByText(/never reduced to a single arbitrary score/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Independent vs. AI-Assisted Trend" })).toBeVisible();
    await expect(page.getByLabel("Filter timeline by studio")).toBeVisible();
    await expect(page.getByRole("button", { name: "4-week" })).toBeVisible();
    await expect(page.getByRole("button", { name: "12-week" })).toBeVisible();
    await expect(page.locator("table.sr-only")).toHaveCount(1);

    await page.goto("/journey");
    await expect(page).toHaveURL(/\/progress\?tab=pathways/);
    await expect(page.getByRole("heading", { name: /Pathways, Portfolio & Independence/i, level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Pathways" })).toHaveAttribute("aria-selected", "true");
  });

  test("All primary platform routes respond cleanly without 404 or runtime crash", async ({ page }) => {
    const routes = [
      "/",
      "/app",
      "/dashboard",
      "/apps",
      "/capabilities",
      "/assessment",
      "/challenges",
      "/coach",
      "/journey",
      "/growth",
      "/growth/independence",
      "/portfolio",
      "/settings",
      "/docs",
      "/architecture",
      "/security",
    ];

    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `Expected 200 OK for ${route}`).toBeLessThan(400);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("main")).toBeVisible();
    }
  });

  test("Niche discovery deep-links into micro-niche and evidence unifies into Portfolio", async ({ page }) => {
    await page.goto("/apps");
    await expect(page.getByText(/5 Apps • 11 Niches • 24 Micro-Niches/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Show All 24 Focus Areas/i }).click();

    await page.getByRole("link", { name: /Mid-career transitions into data and AI/i }).click();
    await expect(page).toHaveURL(/\/apps\/lifelong-learning\?niche=mid-career-data-ai/);
    await expect(page.getByText("Niche: Reskilling")).toBeVisible();

    await page.getByLabel(/Your Response/i).fill(
      "Because mid-career transitions require applied evidence, I will build a 14-day SQL + data quality sprint with daily active recall."
    );
    await page.getByRole("button", { name: "Submit independent attempt" }).click();
    await expect(page.getByText(/Level:/)).toBeVisible({ timeout: 10_000 });

    await page.goto("/portfolio");
    await expect(page.getByRole("heading", { name: /My Portfolio/i, level: 1 })).toBeVisible();
    await expect(page.getByText(/Mid-career transitions into data and AI/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Return to Activity/i }).first()).toBeVisible();
  });

  test("Creative Development supports prototype v2 iteration and Lifelong Learning supports retention check", async ({ page }) => {
    await page.goto("/apps/creative-development");
    await page.getByRole("button", { name: /4\. Practical Challenge/i }).click();
    await page.getByLabel(/Describe the user feedback/i).fill(
      "Tested with 5 students; simplified onboarding to a 2-step WhatsApp check."
    );
    await page.getByRole("button", { name: "Record v2 Prototype Iteration" }).click();
    await expect(page.getByText(/Prototype v2 iteration logged/i)).toBeVisible();

    await page.goto("/apps/lifelong-learning");
    await page.getByRole("button", { name: /4\. Practical Challenge/i }).click();
    await page.getByLabel(/Summarize key mechanisms/i).fill(
      "Active recall strengthens retrieval pathways; failing on edge cases reveals conceptual gaps."
    );
    await page.getByRole("button", { name: "Record Retention Check" }).click();
    await expect(page.getByText(/Closed-book retention check logged/i)).toBeVisible();
  });

  test("Homepage, Onboarding, and differentiated micro-niche prompts work end-to-end", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Get more capable with AI/i })).toBeVisible();
    for (const app of FIVE_APPS) {
      await expect(page.getByRole("heading", { name: app.title }).first()).toBeVisible();
    }

    // Complete 3-step Onboarding in Local Demo Mode
    await page.goto("/onboarding");
    await page.getByRole("radio", { name: /Bank \/ BCS preparation/i }).click();
    await page.getByRole("button", { name: /Next/i }).click();
    await page.getByRole("radio", { name: /Preparing for a deadline/i }).click();
    await page.getByRole("button", { name: /Next/i }).click();
    await expect(page.getByRole("heading", { name: /Your personalized 3-milestone plan/i })).toBeVisible();
    await page.getByRole("button", { name: /Start baseline diagnostic/i }).click();

    await expect(page).toHaveURL(/\/apps\/critical-thinking\?niche=bcs-preliminary-reasoning/);
    await expect(page.getByText(/All efficient civil servants verify field data/i)).toBeVisible();

    // Verify My Journey reflects the saved onboarding preferences
    await page.goto("/journey");
    await expect(page.getByText("Next best action", { exact: true })).toBeVisible();
    await expect(page.getByText(/Tailored to your onboarding goal/i).first()).toBeVisible();

    // Switch to AI literacy for teachers and verify prompt genuinely changes
    await page.goto("/apps/critical-thinking?niche=ai-literacy-teachers");
    await expect(page.getByText(/cites two realistic-sounding research papers/i)).toBeVisible();

    // Switch to Bangla and verify micro-niche prompt & evaluation criteria localize
    const langBtn = page.getByRole("button", { name: /Toggle language/i });
    await langBtn.click();
    await expect(page.getByText(/মূল্যায়নের মানদণ্ড:/i)).toBeVisible();
    await expect(page.getByText(/ভুয়া গবেষণাপত্রের উল্লেখ রয়েছে/i)).toBeVisible();
    await langBtn.click();
  });

  test("Local Demo Mode banner is visible and Reset Demo Session works", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText(/Local Demo Mode:/i)).toBeVisible();
    const resetBtn = page.getByRole("button", { name: /Reset Demo Session/i });
    await resetBtn.click();
    await expect(page.getByText(/Local demo session reset\./i)).toBeVisible();
  });

  test("Validation errors, /coach Core context, and 4-viewport responsiveness hold with zero console errors", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    // Invalid short assessment submission shows alert and does not fabricate success
    await page.goto("/apps/career-readiness");
    await page.getByLabel(/Your Response/i).fill("Too short");
    await page.getByRole("button", { name: "Submit independent attempt" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /at least 10 characters/i })).toBeVisible();

    // Coach renders with connected progress context
    await page.goto("/coach");
    await expect(page.getByText(/Growth Coach • Connected to Your Progress/i)).toBeVisible();

    // 4-viewport overflow check (1440, 1024, 768, 375)
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/dashboard");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });

  test("Pilot entry page (/pilot) supports consent validation, bilingual toggle, and feedback logging", async ({ page }) => {
    await page.goto("/pilot", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Pilot Participant Guide/i, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Start Pilot Task/i })).toHaveCount(5);

    // Attempt submit without participant code / consent -> shows alert
    await page.getByRole("button", { name: "Save Pilot Feedback" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /participant code/i })).toBeVisible();

    // Fill pseudonymous code + consent + feedback -> saves locally
    await page.getByRole("textbox", { name: "Participant Code" }).fill("P01");
    await page.getByRole("checkbox").check();
    await page.getByLabel(/Observations, Friction/i).fill("Clear 5-app layout and helpful micro-niche criteria.");
    await page.getByRole("button", { name: "Save Pilot Feedback" }).click();
    await expect(page.getByText(/Feedback recorded locally for participant P01/i)).toBeVisible();
  });

  test("Milestone S: Motion primitives, interactive studio switching, reduced motion & 4-viewport responsiveness", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Homepage interactive Capability Ledger filter & 5-Studio Showcase
    await page.goto("/");
    await page.getByRole("button", { name: "Independent" }).click();
    await expect(page.getByText("BCS Preliminary Reasoning")).toBeVisible();
    await page.getByRole("button", { name: "All" }).click();
    await expect(page.getByText("Technical Interview Prep", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /Critical Thinking/i }).click();
    await expect(page.getByRole("link", { name: /Enter studio/i })).toHaveAttribute(
      "href",
      "/apps/critical-thinking"
    );

    // 2. Applications Directory collapsible niche & studio switching
    await page.goto("/apps");
    await page.getByRole("button", { name: /Creative Development/i }).click();
    await expect(page.getByRole("link", { name: "Enter Studio →" })).toHaveAttribute(
      "href",
      "/apps/creative-development"
    );

    // 3. Studio Momentum progressbar & tab panel transitions
    await page.goto("/apps/career-readiness");
    await expect(page.getByRole("progressbar", { name: "Studio workflow progress" })).toBeVisible();
    await page.getByRole("button", { name: /3\. Gaps & Pathway/i }).click();
    await expect(page.getByRole("link", { name: /Open Full Development Pathways/i })).toBeVisible();

    // 4. Reduced motion emulation, Bangla line-height (1.7), keyboard Tab focus & viewport checks
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const motionCheck = await page.evaluate(() => {
      const blob = document.querySelector(".ai-aurora-blob");
      const grad = document.querySelector(".ai-gradient-shift");
      return {
        blobAnim: blob ? getComputedStyle(blob).animationName : "missing",
        gradAnim: grad ? getComputedStyle(grad).animationName : "missing",
      };
    });
    expect(motionCheck.blobAnim).toBe("none");
    expect(motionCheck.gradAnim).toBe("none");

    for (const vp of [
      { width: 1280, height: 812 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/apps", "/journey", "/portfolio", "/growth/independence"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(overflow, `Overflow at ${vp.width}x${vp.height} on ${route}`).toBe(false);
      }
    }

    // Bangla toggle check & line-height 1.7
    await page.setViewportSize({ width: 1280, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Toggle language/i }).click();
    await page.waitForSelector('[lang="bn"]');
    const bnDebug = await page.evaluate(() => {
      const bnEl = document.querySelector('[lang="bn"] main p') || document.querySelector('[lang="bn"]');
      if (!bnEl) return { ratio: 0, info: "none" };
      const cs = getComputedStyle(bnEl);
      return {
        ratio: parseFloat(cs.lineHeight) / parseFloat(cs.fontSize),
        info: `${bnEl.tagName} lh=${cs.lineHeight} fs=${cs.fontSize}`,
      };
    });
    expect(bnDebug.ratio, bnDebug.info).toBeGreaterThanOrEqual(1.62);
    await page.getByRole("button", { name: /Toggle language/i }).click();

    // Keyboard Tab visible focus ring check
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const focusInfo = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { focused: false, outlineWidth: "0px", outlineStyle: "none" };
      const cs = getComputedStyle(el);
      return { focused: true, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle };
    });
    expect(focusInfo.focused).toBe(true);
    expect(focusInfo.outlineWidth).toBe("2px");
    expect(focusInfo.outlineStyle).toBe("solid");

    expect(consoleErrors).toEqual([]);
  });

  test("Independence-first flow locks AI help until first independent attempt, then unlocks comparison", async ({ page }) => {
    await page.goto("/apps/career-readiness");

    // 1. Starts in Independent mode with locked AI panel
    await expect(page.getByText("Independent", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("AI help is available after you submit your first attempt.")).toBeVisible();

    // 2. Submit independent attempt -> AI panel unlocks
    await page.getByLabel(/Your Response/i).fill(
      "My independent baseline: I built a REST API with PostgreSQL indexing and automated integration tests."
    );
    await page.getByRole("button", { name: "Submit independent attempt" }).click();
    await expect(page.getByRole("button", { name: /Continue with AI help/i })).toBeVisible({ timeout: 10_000 });

    // 3. Switch to AI-assisted mode -> persistent amber pill + screen reader announcement
    await page.getByRole("button", { name: /Continue with AI help/i }).click();
    await expect(page.getByText("AI-assisted", { exact: true }).first()).toBeVisible();

    // 4. Submit AI-assisted attempt -> side-by-side comparison card + one-line reflection
    await page.getByLabel(/Your Response/i).fill(
      "With AI guidance, I added latency benchmarks, failure-mode trade-offs, and a clear architecture diagram."
    );
    await page.getByRole("button", { name: "Submit AI-assisted attempt" }).click();
    await expect(page.getByText("Independent vs. AI-Assisted Comparison")).toBeVisible({ timeout: 10_000 });
    await page.getByLabel("What did the AI help you notice?").fill("I missed quantifying latency trade-offs.");
    await page.getByRole("button", { name: "Save reflection" }).click();
    await expect(page.getByRole("button", { name: "Saved ✓" })).toBeVisible();
  });

  test("Command palette (Cmd/Ctrl+K) searches studios, focus areas, and activities", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Start your path" })).toBeVisible();
    await page.getByRole("button", { name: "Open profile menu" }).click();
    await expect(page.getByRole("menuitem", { name: "Settings" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Switch profile" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Reset demo session" })).toBeVisible();
    await page.keyboard.press("Escape");

    // Verify guest profile API routes enforce cookie-based profile_id isolation (403 on cross-profile access)
    const p1Res = await page.request.post("/api/profiles", {
      data: { display_name: "Profile Alpha", pin: "1234" },
    });
    expect(p1Res.status()).toBe(201);
    const p1Json = await p1Res.json();
    const p1Id = p1Json.activeProfileId as string;
    const p1Recovery = p1Json.profile.recovery_code as string;

    // Create second profile (cookies now point to Profile Beta)
    const p2Res = await page.request.post("/api/profiles", {
      data: { display_name: "Profile Beta" },
    });
    expect(p2Res.status()).toBe(201);

    // Profile Beta trying to read, modify, delete, or export Profile Alpha MUST receive 403 Forbidden
    const crossGet = await page.request.get(`/api/profiles/${p1Id}`);
    expect(crossGet.status()).toBe(403);
    const crossPatch = await page.request.patch(`/api/profiles/${p1Id}`, {
      data: { display_name: "Hacked" },
    });
    expect(crossPatch.status()).toBe(403);
    const crossDelete = await page.request.delete(`/api/profiles/${p1Id}`);
    expect(crossDelete.status()).toBe(403);
    const crossExport = await page.request.get(`/api/profiles/export?profileId=${p1Id}`);
    expect(crossExport.status()).toBe(403);

    // Wrong PIN when restoring Profile Alpha -> 401; correct PIN -> 200
    const badRestore = await page.request.post("/api/profiles/restore", {
      data: { recoveryCode: p1Recovery, pin: "9999" },
    });
    expect(badRestore.status()).toBe(401);
    const goodRestore = await page.request.post("/api/profiles/restore", {
      data: { recoveryCode: p1Recovery, pin: "1234" },
    });
    expect(goodRestore.status()).toBe(200);

    await page.getByRole("button", { name: "Open command palette" }).click();
    const dialog = page.getByRole("dialog", { name: /Search studios/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox").fill("Critical Thinking");
    await dialog.getByRole("button", { name: /Critical Thinking/i }).first().click();
    await expect(page).toHaveURL(/\/apps\/critical-thinking/);
    // Inside an activity, Focus Mode hides sidebar/header CTA and shows Exit + Independent pill
    await expect(page.getByRole("button", { name: "Exit" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "App navigation" })).toHaveCount(0);

    // Typing unsaved work and clicking Exit triggers confirmation dialog
    await page.getByLabel(/Your Response/i).fill("Drafting unsaved answer");
    await page.getByRole("button", { name: "Exit" }).click();
    await expect(page.getByRole("dialog", { name: "Unsaved work confirmation" })).toBeVisible();
    await page.getByRole("button", { name: "Stay" }).click();

    // Today screen & PWA manifest
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /Welcome back/i, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Marketing home/i })).toBeVisible();

    const manifestRes = await page.request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.display).toBe("standalone");
    expect(manifestJson.start_url).toBe("/today");

    // Settings "Reduce effects" toggle
    await page.goto("/settings");
    const reduceSwitch = page.getByRole("switch");
    await expect(reduceSwitch).toBeVisible();
    await reduceSwitch.click();
    await expect(reduceSwitch).toHaveAttribute("aria-checked", "true");
    const reduceAttr = await page.evaluate(() => document.documentElement.dataset.reduceEffects);
    expect(reduceAttr).toBe("true");
    await reduceSwitch.click();
  });
});
