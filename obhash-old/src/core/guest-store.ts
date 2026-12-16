import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AppSlug,
  EvidenceRecord,
  UserCompetencyRecord,
} from "./types";
import type { AssessmentEvaluationResult } from "./assessment";
import type { ChallengeSubmission } from "./learning";

export interface GuestGoal {
  appSlug?: AppSlug;
  microNicheId?: string;
  level?: string;
  weeklyTime?: string;
  label?: string;
}

export interface GuestProfile {
  id: string;
  display_name: string;
  goal: GuestGoal | null;
  preferred_language: "en" | "bn";
  created_at: string;
  last_active_at: string;
  pin_hash: string | null;
  recovery_code: string;
  /** Reserved for attaching real authentication later without creating a new profile */
  email: string | null;
}

export interface PublicGuestProfile {
  id: string;
  display_name: string;
  goal: GuestGoal | null;
  preferred_language: "en" | "bn";
  created_at: string;
  last_active_at: string;
  has_pin: boolean;
  recovery_code: string;
  email: string | null;
}

interface StoreData {
  version: 1;
  profiles: Record<string, GuestProfile>;
  evidence: Record<string, EvidenceRecord[]>;
  assessments: Record<string, AssessmentEvaluationResult[]>;
  challenges: Record<string, ChallengeSubmission[]>;
  competencyProfiles: Record<string, Record<string, UserCompetencyRecord>>;
}

function getStorePath(): string {
  const dir = process.env.OBHASH_DATA_DIR || path.join(process.cwd(), ".obhash-data");
  return path.join(dir, "store.json");
}

function createEmptyStore(): StoreData {
  return {
    version: 1,
    profiles: {},
    evidence: {},
    assessments: {},
    challenges: {},
    competencyProfiles: {},
  };
}

function readStore(): StoreData {
  const filePath = getStorePath();
  try {
    if (!fs.existsSync(filePath)) {
      return createEmptyStore();
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      version: 1,
      profiles: parsed.profiles ?? {},
      evidence: parsed.evidence ?? {},
      assessments: parsed.assessments ?? {},
      challenges: parsed.challenges ?? {},
      competencyProfiles: parsed.competencyProfiles ?? {},
    };
  } catch {
    return createEmptyStore();
  }
}

function writeStore(data: StoreData): void {
  const filePath = getStorePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

export function hashPin(pin: string): string {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error("PIN must be exactly 4 digits.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, pinHash: string | null): boolean {
  if (!pinHash) return true;
  if (!/^\d{4}$/.test(pin)) return false;
  const [salt, expectedHex] = pinHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(pin, salt, 32);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function generateRecoveryCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += chars[bytes[i] % chars.length];
    part2 += chars[bytes[i + 4] % chars.length];
  }
  return `OBH-${part1}-${part2}`;
}

export function toPublicProfile(profile: GuestProfile): PublicGuestProfile {
  return {
    id: profile.id,
    display_name: profile.display_name,
    goal: profile.goal,
    preferred_language: profile.preferred_language,
    created_at: profile.created_at,
    last_active_at: profile.last_active_at,
    has_pin: Boolean(profile.pin_hash),
    recovery_code: profile.recovery_code,
    email: profile.email,
  };
}

export function getGuestProfile(profileId: string): GuestProfile | null {
  const store = readStore();
  return store.profiles[profileId] ?? null;
}

export function ensureGuestProfile(profileId: string): GuestProfile {
  const store = readStore();
  const existing = store.profiles[profileId];
  if (existing) {
    return existing;
  }
  const now = new Date().toISOString();
  const created: GuestProfile = {
    id: profileId,
    display_name: "Explorer",
    goal: null,
    preferred_language: "en",
    created_at: now,
    last_active_at: now,
    pin_hash: null,
    recovery_code: generateRecoveryCode(),
    email: null,
  };
  store.profiles[profileId] = created;
  writeStore(store);
  return created;
}

export function createGuestProfile(input: {
  id?: string;
  display_name?: string;
  pin?: string | null;
  preferred_language?: "en" | "bn";
  goal?: GuestGoal | null;
}): GuestProfile {
  const store = readStore();
  const id = input.id || crypto.randomUUID();
  const now = new Date().toISOString();
  const pin_hash = input.pin ? hashPin(input.pin) : null;
  const profile: GuestProfile = {
    id,
    display_name: (input.display_name || "Explorer").trim() || "Explorer",
    goal: input.goal ?? null,
    preferred_language: input.preferred_language === "bn" ? "bn" : "en",
    created_at: now,
    last_active_at: now,
    pin_hash,
    recovery_code: generateRecoveryCode(),
    email: null,
  };
  store.profiles[id] = profile;
  writeStore(store);
  return profile;
}

export function updateGuestProfile(
  profileId: string,
  updates: {
    display_name?: string;
    goal?: GuestGoal | null;
    preferred_language?: "en" | "bn";
    pin?: string | null;
    email?: string | null;
  }
): GuestProfile | null {
  const store = readStore();
  const profile = store.profiles[profileId];
  if (!profile) return null;

  if (typeof updates.display_name === "string" && updates.display_name.trim()) {
    profile.display_name = updates.display_name.trim();
  }
  if (updates.goal !== undefined) {
    profile.goal = updates.goal;
  }
  if (updates.preferred_language === "en" || updates.preferred_language === "bn") {
    profile.preferred_language = updates.preferred_language;
  }
  if (updates.pin !== undefined) {
    profile.pin_hash = updates.pin ? hashPin(updates.pin) : null;
  }
  if (updates.email !== undefined) {
    profile.email = updates.email;
  }
  profile.last_active_at = new Date().toISOString();
  store.profiles[profileId] = profile;
  writeStore(store);
  return profile;
}

export function deleteGuestProfile(profileId: string): boolean {
  const store = readStore();
  if (!store.profiles[profileId]) return false;
  delete store.profiles[profileId];
  delete store.evidence[profileId];
  delete store.assessments[profileId];
  delete store.challenges[profileId];
  delete store.competencyProfiles[profileId];
  writeStore(store);
  return true;
}

export function listDeviceProfiles(profileIds: string[]): PublicGuestProfile[] {
  const store = readStore();
  return profileIds
    .map((id) => store.profiles[id])
    .filter((p): p is GuestProfile => Boolean(p))
    .map(toPublicProfile);
}

export function findProfileByRecoveryCode(code: string): GuestProfile | null {
  const normalized = code.trim().toUpperCase();
  const store = readStore();
  for (const profile of Object.values(store.profiles)) {
    if (profile.recovery_code.toUpperCase() === normalized) {
      return profile;
    }
  }
  return null;
}

// --- Per-Profile Evidence, Assessments, Challenges & Competency Profiles ---

export function getStoredEvidence(profileId: string): EvidenceRecord[] {
  const store = readStore();
  return store.evidence[profileId] ?? [];
}

export function saveStoredEvidence(profileId: string, record: EvidenceRecord): void {
  const store = readStore();
  ensureTouchProfile(store, profileId);
  const existing = store.evidence[profileId] ?? [];
  existing.unshift(record);
  store.evidence[profileId] = existing;
  writeStore(store);
}

export function clearStoredEvidence(profileId: string): void {
  const store = readStore();
  delete store.evidence[profileId];
  writeStore(store);
}

export function getStoredAssessments(profileId: string): AssessmentEvaluationResult[] {
  const store = readStore();
  return store.assessments[profileId] ?? [];
}

export function saveStoredAssessment(
  profileId: string,
  result: AssessmentEvaluationResult
): void {
  const store = readStore();
  ensureTouchProfile(store, profileId);
  const existing = store.assessments[profileId] ?? [];
  existing.unshift(result);
  store.assessments[profileId] = existing;
  writeStore(store);
}

export function clearStoredAssessments(profileId: string): void {
  const store = readStore();
  delete store.assessments[profileId];
  writeStore(store);
}

export function getStoredChallenges(profileId: string): ChallengeSubmission[] {
  const store = readStore();
  return store.challenges[profileId] ?? [];
}

export function saveStoredChallenge(
  profileId: string,
  submission: ChallengeSubmission
): void {
  const store = readStore();
  ensureTouchProfile(store, profileId);
  const existing = store.challenges[profileId] ?? [];
  existing.unshift(submission);
  store.challenges[profileId] = existing;
  writeStore(store);
}

export function clearStoredChallenges(profileId: string): void {
  const store = readStore();
  delete store.challenges[profileId];
  writeStore(store);
}

export function getStoredCompetencyMap(
  profileId: string
): Record<string, UserCompetencyRecord> {
  const store = readStore();
  return store.competencyProfiles[profileId] ?? {};
}

export function saveStoredCompetencyProfile(
  profileId: string,
  competencySlug: string,
  profile: UserCompetencyRecord
): void {
  const store = readStore();
  ensureTouchProfile(store, profileId);
  const userMap = store.competencyProfiles[profileId] ?? {};
  userMap[competencySlug] = profile;
  store.competencyProfiles[profileId] = userMap;
  writeStore(store);
}

export function clearStoredCompetencyProfiles(profileId: string): void {
  const store = readStore();
  delete store.competencyProfiles[profileId];
  writeStore(store);
}

export function exportGuestProfileBundle(profileId: string) {
  const store = readStore();
  const profile = store.profiles[profileId];
  if (!profile) return null;
  return {
    exportedAt: new Date().toISOString(),
    profile: toPublicProfile(profile),
    evidence: store.evidence[profileId] ?? [],
    assessments: store.assessments[profileId] ?? [],
    challenges: store.challenges[profileId] ?? [],
    competencyProfiles: store.competencyProfiles[profileId] ?? {},
  };
}

function ensureTouchProfile(store: StoreData, profileId: string): void {
  const now = new Date().toISOString();
  if (!store.profiles[profileId]) {
    store.profiles[profileId] = {
      id: profileId,
      display_name: "Explorer",
      goal: null,
      preferred_language: "en",
      created_at: now,
      last_active_at: now,
      pin_hash: null,
      recovery_code: generateRecoveryCode(),
      email: null,
    };
  } else {
    store.profiles[profileId].last_active_at = now;
  }
}
