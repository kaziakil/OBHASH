/** Moves focus to an element once React has drawn it, for when the control just used is gone. */
export function focusSoon(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}
