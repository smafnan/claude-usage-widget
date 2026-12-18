// Background, tray and manual refresh share one request and the same cooldown.
function createPoller(fetchUsage, publish, clock = Date.now) {
  let pending,
    failures = 0,
    blockedUntil = 0,
    previous,
    last;
  async function run() {
    let delay = 60000;
    try {
      const { data, plan } = await fetchUsage();
      failures = 0;
      previous = last = { ok: true, data, plan, fetchedAt: clock() };
    } catch (error) {
      const code = error.code || "NETWORK";
      const auth = [
        "NO_CREDENTIALS",
        "REFRESH_FAILED",
        "HTTP_401",
        "HTTP_403",
      ].includes(code);
      if (auth) previous = null;
      delay = Math.min(
        900000,
        (code === "HTTP_429" ? 60000 : 15000) * 2 ** Math.min(failures++, 6),
      );
      if (auth) delay = 120000;
      if (error.retryAfter > 0)
        delay = Math.max(delay, Math.min(86400000, error.retryAfter));
      blockedUntil = clock() + delay;
      last = {
        ...previous,
        ok: false,
        auth,
        code,
        stale: !!previous,
        retry: blockedUntil,
        message: auth
          ? "Sign in to refresh usage."
          : code === "HTTP_429"
            ? "Rate limited"
            : "Unable to refresh",
      };
    }
    publish(last, delay);
    return last;
  }
  return function poll(afterLogin = false) {
    if (pending) return afterLogin ? pending.then(() => poll(true)) : pending;
    if (afterLogin) {
      blockedUntil = 0;
      previous = null;
      failures = 0;
    }
    if (clock() < blockedUntil) return Promise.resolve(last);
    pending = run().finally(() => {
      pending = null;
    });
    return pending;
  };
}
module.exports = { createPoller };
