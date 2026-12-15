"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard, Button, Tag } from "@/components/ui";
import type { PublicGuestProfile } from "@/core/guest-store";

interface ProfileSwitcherModalProps {
  open: boolean;
  onClose: () => void;
  onProfileChanged?: (profile: PublicGuestProfile) => void;
}

export function ProfileSwitcherModal({
  open,
  onClose,
  onProfileChanged,
}: ProfileSwitcherModalProps) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<PublicGuestProfile[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  // Create profile form
  const [newName, setNewName] = useState("");
  const [newPin, setNewPin] = useState("");

  // Rename active profile
  const [renameText, setRenameText] = useState("");

  // Switch PIN prompt
  const [pinTargetId, setPinTargetId] = useState<string | null>(null);
  const [switchPin, setSwitchPin] = useState("");

  // Restore via recovery code
  const [recoveryCode, setRecoveryCode] = useState("");
  const [restorePin, setRestorePin] = useState("");

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profiles", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load profiles.");
      } else {
        setProfiles(data.profiles || []);
        setActiveId(data.activeProfileId || "");
        const active = (data.profiles as PublicGuestProfile[] | undefined)?.find(
          (p) => p.id === data.activeProfileId
        );
        if (active) {
          setRenameText(active.display_name);
          onProfileChanged?.(active);
        }
      }
    } catch {
      setError("Network error while loading profiles.");
    } finally {
      setLoading(false);
    }
  }, [onProfileChanged]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      setConfirmDelete(false);
      setPinTargetId(null);
      setSwitchPin("");
      setStatus(null);
      void loadProfiles();
    });
    return () => cancelAnimationFrame(id);
  }, [open, loadProfiles]);

  if (!open) return null;

  const activeProfile = profiles.find((p) => p.id === activeId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: newName.trim() || "Explorer",
          pin: newPin.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create profile.");
        return;
      }
      setNewName("");
      setNewPin("");
      setStatus(`Created & switched to "${data.profile.display_name}".`);
      await loadProfiles();
      router.refresh();
    } catch {
      setError("Failed to create profile.");
    }
  };

  const handleSwitch = async (profileId: string, pin?: string) => {
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/profiles/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresPin) {
          setPinTargetId(profileId);
        }
        setError(data.error || "Could not switch profile.");
        return;
      }
      setPinTargetId(null);
      setSwitchPin("");
      setStatus(`Switched to "${data.profile.display_name}".`);
      await loadProfiles();
      router.refresh();
    } catch {
      setError("Failed to switch profile.");
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !renameText.trim()) return;
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(`/api/profiles/${activeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: renameText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not rename profile.");
        return;
      }
      setStatus(`Renamed profile to "${data.profile.display_name}".`);
      await loadProfiles();
      router.refresh();
    } catch {
      setError("Failed to rename profile.");
    }
  };

  const handleDelete = async () => {
    if (!activeId) return;
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(`/api/profiles/${activeId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not delete profile.");
        return;
      }
      setConfirmDelete(false);
      setStatus("Profile deleted.");
      await loadProfiles();
      router.refresh();
    } catch {
      setError("Failed to delete profile.");
    }
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryCode.trim()) return;
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/profiles/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recoveryCode: recoveryCode.trim(),
          pin: restorePin.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not restore profile.");
        return;
      }
      setRecoveryCode("");
      setRestorePin("");
      setStatus(`Restored "${data.profile.display_name}".`);
      await loadProfiles();
      router.refresh();
    } catch {
      setError("Failed to restore profile.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guest Profiles & Recovery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div className="w-full max-w-xl my-8" onClick={(e) => e.stopPropagation()}>
        <GlassCard padding="lg" className="space-y-6 bg-[var(--ai-bg)]/95">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--ai-panel-border)] pb-4">
            <div>
              <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
                Device Guest Profiles
              </span>
              <h2 className="text-xl font-bold text-[var(--ai-text)]">
                Switch, Create or Restore Profile
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile dialog"
              className="px-2.5 py-1 rounded-full border border-[var(--ai-panel-border)] text-xs text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
            >
              ✕
            </button>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-[var(--ai-assisted)] bg-[var(--ai-assisted-soft)] border border-[var(--ai-assisted)]/40 rounded-[var(--ai-radius-row)] px-3 py-2">
              {error}
            </p>
          )}
          {status && (
            <p role="status" className="text-xs font-semibold text-[var(--ai-independent)] bg-[var(--ai-independent-soft)] border border-[var(--ai-independent)]/40 rounded-[var(--ai-radius-row)] px-3 py-2">
              {status}
            </p>
          )}

          {/* Active Profile Recovery Code & Export */}
          {activeProfile && (
            <div className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold tracking-normal text-[var(--ai-muted)] block">
                    Active Profile Recovery Code
                  </span>
                  <code className="text-sm font-bold text-[var(--ai-text)]">
                    {activeProfile.recovery_code}
                  </code>
                </div>
                <a
                  href="/api/profiles/export"
                  download
                  className="px-3 py-1.5 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] text-xs font-semibold text-[var(--ai-text)]"
                >
                  Export JSON ↓
                </a>
              </div>

              <form onSubmit={handleRename} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  aria-label="Rename active profile"
                  className="flex-1 min-w-[140px] rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/60 px-3 py-1.5 text-xs text-[var(--ai-text)]"
                />
                <Button type="submit" variant="ghost" size="sm">
                  Rename
                </Button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3 py-1.5 rounded-full border border-[var(--ai-assisted)]/40 text-xs font-semibold text-[var(--ai-assisted)] hover:bg-[var(--ai-assisted-soft)]"
                  >
                    Delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3 py-1.5 rounded-full bg-[var(--ai-assisted)] text-[#080B1A] text-xs font-bold"
                  >
                    Confirm Delete
                  </button>
                )}
              </form>
            </div>
          )}

          {/* Device Profiles List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold tracking-normal text-[var(--ai-muted)]">
              Profiles on this device ({profiles.length})
            </h3>
            {loading ? (
              <p className="text-xs text-[var(--ai-muted)]">Loading profiles...</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {profiles.map((p) => {
                  const isActive = p.id === activeId;
                  return (
                    <div
                      key={p.id}
                      className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-xs text-[var(--ai-text)] break-words">
                          {p.display_name}
                        </span>
                        {isActive && <Tag variant="independent">Active</Tag>}
                        {p.has_pin && <Tag variant="neutral">PIN</Tag>}
                      </div>

                      {!isActive && (
                        pinTargetId === p.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="password"
                              maxLength={4}
                              inputMode="numeric"
                              value={switchPin}
                              onChange={(e) => setSwitchPin(e.target.value)}
                              placeholder="4-digit PIN"
                              className="w-24 rounded-lg border border-[var(--ai-panel-border)] bg-[var(--ai-bg)] px-2 py-1 text-xs text-[var(--ai-text)]"
                            />
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleSwitch(p.id, switchPin)}
                            >
                              Unlock
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              p.has_pin ? setPinTargetId(p.id) : void handleSwitch(p.id)
                            }
                          >
                            Switch →
                          </Button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Create New & Restore Forms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--ai-panel-border)]">
            <form onSubmit={handleCreate} className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--ai-text)]">Create New Profile</h3>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Display name (e.g. Rafi)"
                className="w-full rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3 py-1.5 text-xs text-[var(--ai-text)]"
              />
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Optional 4-digit PIN"
                className="w-full rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3 py-1.5 text-xs text-[var(--ai-text)]"
              />
              <Button type="submit" variant="primary" size="sm" className="w-full">
                Create Profile
              </Button>
            </form>

            <form onSubmit={handleRestore} className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--ai-text)]">Restore a Profile</h3>
              <input
                type="text"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="Recovery code (OBH-XXXX-XXXX)"
                className="w-full rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3 py-1.5 text-xs text-[var(--ai-text)] "
              />
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={restorePin}
                onChange={(e) => setRestorePin(e.target.value)}
                placeholder="PIN (if protected)"
                className="w-full rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3 py-1.5 text-xs text-[var(--ai-text)]"
              />
              <Button type="submit" variant="ghost" size="sm" className="w-full">
                Restore Profile
              </Button>
            </form>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
