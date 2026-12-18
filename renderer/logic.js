const Logic = (() => {
  const minute = 60000,
    hour = 60 * minute;
  function normalize(data = {}, now = Date.now()) {
    const legacy = [
      ["five_hour", "session"],
      ["seven_day", "weekly_all"],
      ["seven_day_sonnet", "weekly_scoped", "Sonnet"],
      ["seven_day_opus", "weekly_scoped", "Opus"],
      ["seven_day_fable", "weekly_scoped", "Fable"],
    ].map(([key, kind, model]) => {
      const value = data?.[key];
      return (
        value && {
          kind,
          model,
          percent: value.utilization,
          resets_at: value.resets_at,
        }
      );
    });
    const limits =
      Array.isArray(data?.limits) && data.limits.length ? data.limits : legacy;
    return limits.filter(Boolean).map((l, i) => {
      const end = Date.parse(l.resets_at) || null;
      const expired = end !== null && end <= now;
      const model = [
        l.scope?.model?.display_name,
        l.model?.display_name,
        l.model,
      ].find((v) => typeof v === "string" && v.trim());
      const name =
        l.kind === "session"
          ? "Session"
          : l.kind === "weekly_all"
            ? "All models"
            : model ||
              (l.kind === "weekly_scoped" ? "Model limit" : l.kind || "Other");
      const used =
        Number.isFinite(l.percent) && l.percent >= 0 && l.percent <= 100
          ? l.percent
          : null;
      return {
        key: String(l.kind) + ":" + i,
        name: String(name),
        session: l.kind === "session",
        overall: l.kind === "weekly_all",
        scoped: l.kind === "weekly_scoped",
        weekly: l.kind?.startsWith?.("weekly"),
        left: expired || used === null ? null : 100 - used,
        end,
        expired,
      };
    });
  }
  function retain(points, days, now) {
    const cutoff = now - (days ? days * 24 * hour : hour);
    return points
      .filter(
        (p) =>
          Number.isFinite(p.at) &&
          p.at >= cutoff &&
          p.at <= now &&
          Number.isFinite(p.end) &&
          Number.isFinite(p.left) &&
          p.left >= 0 &&
          p.left <= 100,
      )
      .slice(-45000);
  }
  function record(points, p) {
    if (!p?.end || p.left == null || p.at >= p.end) return points;
    const prev = points.at(-1);
    if (prev && prev.at >= p.at) return points;
    if (
      prev &&
      prev.end === p.end &&
      p.at - prev.at < minute &&
      p.left === prev.left
    )
      return points;
    return [...points, p];
  }
  function forecast(points, now, end) {
    const a = points.filter(
      (p) => p.end === end && p.at >= now - 45 * minute && p.at <= now,
    );
    const first = a[0],
      last = a.at(-1);
    if (
      !end ||
      end <= now ||
      a.length < 3 ||
      now - last.at > 5 * minute ||
      last.left <= 0 ||
      last.at - first.at < 10 * minute
    )
      return null;
    if (a.some((p, i) => i && p.left > a[i - 1].left)) return null;
    const spent = first.left - last.left;
    if (spent < 1) return null;
    const at = last.at + (last.left * (last.at - first.at)) / spent;
    if (at <= now) return null;
    return {
      at,
      minutes: Math.round((end - at) / minute),
      span: Math.round((last.at - first.at) / minute),
      rate: (spent * hour) / (last.at - first.at),
    };
  }
  function quiet(date, pref) {
    if (!pref.quiet) return false;
    const current =
      String(date.getHours()).padStart(2, "0") +
      ":" +
      String(date.getMinutes()).padStart(2, "0");
    const { from, to } = pref;
    return from <= to
      ? current >= from && current < to
      : current >= from || current < to;
  }
  // Process each fresh sample once. Muted crossings stay consumed, even after a restart.
  function alerts(state, s, now, pref) {
    if (!s?.end || s.left == null || s.end <= now) return { state, events: [] };
    let events = [];
    const next = {
      end: s.end,
      sent: state?.end === s.end ? [...state.sent] : [],
    };
    if (
      state &&
      state.end !== s.end &&
      now >= state.end &&
      now - state.end < 30 * minute &&
      pref.reset
    )
      events.push("reset");
    for (const level of [20, 10, 5]) {
      if (s.left <= level && !next.sent.includes(level)) {
        next.sent.push(level);
        if (pref.levels.includes(level)) events.push(level);
      }
    }
    return { state: next, events: quiet(new Date(now), pref) ? [] : events };
  }
  return { normalize, retain, record, forecast, quiet, alerts };
})();
if (typeof module !== "undefined") module.exports = Logic;
