import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createGuestProfile,
  findProfileByRecoveryCode,
  getGuestProfile,
  getStoredEvidence,
  hashPin,
  saveStoredEvidence,
  toPublicProfile,
  verifyPin,
  updateGuestProfile,
} from "../src/core/guest-store";

describe("Guest Profiles — Persistence, PIN Hashing & Per-Profile Isolation", () => {
  let tempDir = "";

  before(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "obhash-guest-test-"));
    process.env.OBHASH_DATA_DIR = tempDir;
  });

  after(() => {
    delete process.env.OBHASH_DATA_DIR;
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("hashes 4-digit PINs with a random salt and never stores plain-text PINs", () => {
    const profile = createGuestProfile({
      display_name: "Nadia",
      pin: "4821",
      preferred_language: "bn",
    });

    assert.ok(profile.pin_hash);
    assert.ok(!profile.pin_hash.includes("4821"));
    assert.equal(verifyPin("4821", profile.pin_hash), true);
    assert.equal(verifyPin("0000", profile.pin_hash), false);

    const pub = toPublicProfile(profile);
    assert.equal(pub.has_pin, true);
    assert.equal("pin_hash" in pub, false);
    assert.equal(pub.email, null);

    // Ensure hashPin generates distinct salts
    const h1 = hashPin("1234");
    const h2 = hashPin("1234");
    assert.notEqual(h1, h2);
  });

  it("isolates evidence per profile_id and persists across disk reads", () => {
    const p1 = createGuestProfile({ display_name: "User One" });
    const p2 = createGuestProfile({ display_name: "User Two" });

    saveStoredEvidence(p1.id, {
      id: "ev-p1-1",
      userId: p1.id,
      applicationSlug: "career-readiness",
      competencySlug: "career-role-alignment",
      sourceType: "assessment",
      sourceId: "att-1",
      assistanceMode: "independent",
      conditionNotes: "baseline",
      title: "User One Diagnostic",
      summary: "Independent summary",
      proficiencyDemonstrated: "Developing",
      score: 2.8,
      provenance: { evaluatedBy: "simulated-rubric", frameworkVersion: "v2.0.0-mvp" },
      createdAt: new Date().toISOString(),
    });

    assert.equal(getStoredEvidence(p1.id).length, 1);
    assert.equal(getStoredEvidence(p2.id).length, 0);

    // Recovery code lookup & future email attachment
    const found = findProfileByRecoveryCode(p1.recovery_code);
    assert.equal(found?.id, p1.id);

    const attached = updateGuestProfile(p1.id, { email: "nadia@example.com" });
    assert.equal(attached?.email, "nadia@example.com");
    assert.equal(getGuestProfile(p1.id)?.email, "nadia@example.com");
  });
});
