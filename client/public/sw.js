/* Retired: the old shell worker proxied + cached every request (models, textures) and slowed loading.
   This version just wipes its caches and unregisters itself on clients that still have the old one. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .catch(() => undefined)
  );
});
