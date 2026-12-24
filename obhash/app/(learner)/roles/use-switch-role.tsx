"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRole } from "@/store/queries";
import type { Role } from "@/store/types";

/** Shown next to the button when any role has results */
export const RESULTS_STAY = "If you change your target role, your results, lessons and report stay saved. They come back when you switch back.";

/** Sets a role as the target and opens its next page. Asks first when the present role has results. Render `dialog` once. */
export function useSwitchRole() {
  const router = useRouter();
  const { targetRoleId, baseline, reassessment, setTargetRole } = useLearnerStore();
  const current = useRole(targetRoleId ?? "").data?.title ?? "your present role";
  // The role stays set while the dialog closes, so its text does not change on the way out.
  const [next, setNext] = useState<Role | null>(null);
  const [open, setOpen] = useState(false);

  function go(role: Role) {
    setTargetRole(role.id);
    router.push(role.hasTest ? "/assessment/check" : `/roles/${role.id}`);
  }
  function switchTo(role: Role) {
    if (role.id === targetRoleId || (!baseline && !reassessment)) return go(role);
    setNext(role);
    setOpen(true);
  }
  const dialog = (
    <ConfirmDialog
      open={open} onOpenChange={setOpen} title={`Switch to ${next?.title ?? "this role"}?`}
      text={`Your results, lessons and report for ${current} stay saved. They come back when you switch back.`}
      action="Switch role" onConfirm={() => { if (next) go(next); }}
    />
  );
  return { switchTo, dialog };
}
