// This browser's side of study reminders: permission, service worker and push subscription.

export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function thisDevice(): Promise<PushSubscription | null> {
  if (!canPush()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Asks for permission, so call it only from a click. Returns "blocked" when the learner or the browser says no. */
export async function addThisDevice(publicKey: string): Promise<PushSubscription | "blocked"> {
  if ((await Notification.requestPermission()) !== "granted") return "blocked";
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const reg = await navigator.serviceWorker.ready;
  // An older subscription may belong to another account or to replaced keys.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
}

/** Stops reminders in this browser. The server removes the device when the push service says it is gone. Never throws. */
export async function dropThisDevice(): Promise<void> {
  try { await (await thisDevice())?.unsubscribe(); } catch { /* leaving the account must not fail on this */ }
}
