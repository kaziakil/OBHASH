// Shows study reminders (lib/reminders/server.ts sends them). It caches nothing.

self.addEventListener("push", (event) => {
  const { title = "OBHASH", body = "Time for a short study session.", url = "/dashboard" } = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(title, {
    body, icon: "/brand/icon-192.png", tag: "obhash-reminder", data: { url },
    actions: [{ action: "settings", title: "Change or turn off" }],
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Always a new window: an open tab may hold a running test.
  event.waitUntil(self.clients.openWindow(event.action === "settings" ? "/reminders" : event.notification.data.url));
});
