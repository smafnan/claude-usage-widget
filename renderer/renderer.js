const $ = (id) => document.getElementById(id);
const paths = {
  settings:
    "M12 3C6 3 2 7 2 12s4 9 9 9c2 0 3-1 2-3s0-3 2-3h3c6 0 5-12-6-12Z M7 12h.3M10 8h.3M15 8h.3M18 11h.3",
  close: "M6 6l12 12M6 18 18 6",
  left: "M19 12H5m6-6-6 6 6 6",
  bell: "M18 9a6 6 0 0 0-12 0c0 7-3 6-3 9h18c0-3-3-2-3-9M10 21q2 2 4 0",
  down: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  chart: "M3 18l6-7 4 4 8-10M15 5h6v6",
  refresh: "M21 10a9 9 0 1 0-2 8M21 4v6h-6",
  right: "m9 6 6 6-6 6",
};
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  paths[name] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((b) => (b.innerHTML = icon(b.dataset.icon)));
document
  .querySelectorAll(".logo")
  .forEach(
    (b) =>
      (b.innerHTML =
        '<svg aria-hidden="true" class="brand" viewBox="0 0 24 24">' +
        Array.from(
          { length: 12 },
          (_, i) =>
            '<path stroke-width="2.5" transform="rotate(' +
            i * 30 +
            ' 12 12)" d="M12 12l' +
            (i % 2 ? ".5" : "-.3") +
            " -" +
            (i % 3 ? 10 : 9) +
            '"/>',
        ).join("") +
        "</svg>"),
  );

const api = typeof window.widget?.onUsage === "function" ? window.widget : null;
const demo = !api;
const names = {
  Mountain: "Mountain sunset",
  Japan: "Japanese countryside",
  Aurora: "Arctic aurora",
  Neon: "Cyberpunk skyline",
  Mono: "Minimal monochrome",
};
const minute = 60000,
  hour = minute * 60,
  week = hour * 168;
function load(key, fallback) {
  if (demo) return fallback;
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  if (demo) return;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    $("storage").textContent = "Local preferences could not be saved.";
  }
}
const pref = {
  theme: "Mountain",
  layout: "Sundial",
  days: 0,
  levels: [],
  quiet: false,
  from: "22:00",
  to: "07:00",
  reset: false,
  used: false,
  absolute: false,
  compact: false,
  ...load("sundial", {}),
};
let points = Logic.retain(load("usage-history", []), pref.days, Date.now());
let sent = load("alert-window", null);
let latest = {},
  limits = [],
  session,
  details = "",
  panel = -1,
  artKey = "",
  activeDemo = 0;
const rows = new Map();
function persist() {
  save("sundial", pref);
  points = Logic.retain(points, pref.days, Date.now());
  save("usage-history", pref.days ? points : null);
}
function text(el, str) {
  if (el.textContent !== str) el.textContent = str;
}
const shortDate = (ts) =>
  new Date(ts).toLocaleString([], {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const clock = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const pad = (n) => String(n).padStart(2, "0");
const pct = (left, used = false) =>
  left == null ? "—" : Math.round(used ? 100 - left : left) + "%";
function remaining(end, short = false) {
  if (!end) return "No reset time";
  const s = Math.ceil((end - Date.now()) / 1000);
  if (s <= 0) return "Awaiting update";
  if (pref.absolute) return short ? shortDate(end) : clock(end);
  if (s >= 86400)
    return Math.floor(s / 86400) + "d " + Math.floor((s % 86400) / 3600) + "h";
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return short ? h + "h " + pad(m) + "m" : h + ":" + pad(m) + ":" + pad(s % 60);
}
function openPage(index) {
  panel = index;
  $("panel").hidden = index < 0;
  $("viewport").scrollTop = 0;
  if (index >= 0) {
    $("page").textContent = ["Choose design", "Notifications", "Usage history"][
      index
    ];
    ["design", "alerts", "past"].forEach(
      (id, i) => ($(id).hidden = i !== index),
    );
    Array.from($("tabs").children).forEach((b, i) =>
      b.setAttribute("aria-selected", index === i),
    );
    if (index === 0) drawThemes();
    if (index === 2) historyView();
  }
  render();
}
function toggleDetail(key) {
  details = details === key ? "" : key;
  render();
}
function drawThemes() {
  if ($("themes").children.length) return;
  for (const [id, label] of Object.entries({ ...names, Classic: "Classic" })) {
    const b = document.createElement("button"),
      thumb = document.createElement("canvas");
    thumb.width = 1110;
    thumb.height = 672;
    if (id === "Classic") {
      const c = thumb.getContext("2d");
      c.fillStyle = "#16161b";
      c.fillRect(0, 0, 1110, 672);
      for (const [i, color] of ["#76c9a1", "#76c9a1", "#ffb35d"].entries()) {
        const y = 175 + i * 136;
        c.fillStyle = "#454554";
        c.fillRect(112, y, 886, 38);
        c.fillStyle = color;
        c.fillRect(112, y, [470, 330, 736][i], 38);
        c.fillStyle = "#bcbac2";
        c.fillRect(112, y - 42, [230, 370, 180][i], 14);
      }
    } else landscape(0.62, false, id, thumb);
    if (id === "Mono") thumb.style.filter = "grayscale(1)";
    b.dataset.theme = id;
    b.append(thumb, label);
    b.onclick = () => {
      pref.layout = id === "Classic" ? "Classic" : "Sundial";
      if (id !== "Classic") pref.theme = id;
      persist();
      openPage(-1);
      $(pref.compact ? "miniDesign" : "settings").focus({
        preventScroll: true,
      });
    };
    $("themes").append(b);
  }
}
function settings() {
  $("environment").value = pref.theme;
  $("days").value = String(pref.days);
  for (const id of ["reset", "quiet"]) $(id).checked = pref[id];
  for (const id of ["from", "to"]) {
    $(id).value = pref[id];
    $(id).disabled = !pref.quiet;
  }
  for (const c of document.querySelectorAll(".checks input"))
    c.checked = pref.levels.includes(+c.value);
  for (const b of $("themes").children)
    b.setAttribute(
      "aria-pressed",
      (pref.layout === "Classic" ? "Classic" : pref.theme) === b.dataset.theme,
    );
  $("bell").classList.toggle("active", pref.levels.length > 0 || pref.reset);
}
function historyView() {
  const now = Date.now(),
    recent = points.filter(
      (p) => p.at >= now - 45 * minute && p.end === session?.end,
    );
  const path = recent
    .map(
      ({ at, left }, i) =>
        (i ? "L" : "M") +
        (28 + 264 * (1 - (now - at) / (45 * minute))) +
        " " +
        (73 - left * 0.65),
    )
    .join(" ");
  $("graph").innerHTML =
    '<text x="4" y="11">100</text><text x="8" y="43">50</text><text x="12" y="76">0</text><path d="M28 8H294M28 40H294M28 73H294" stroke="#ffffff20" stroke-dasharray="3 5"/><path d="' +
    path +
    '" stroke="#91d8c2" stroke-width="2.5"/>' +
    recent
      .map(
        (p) =>
          '<circle cx="' +
          (28 + 264 * (1 - (now - p.at) / (45 * minute))) +
          '" cy="' +
          (73 - p.left * 0.65) +
          '" r="2.7"/>',
      )
      .join("");
  const forecast = Logic.forecast(points, now, session?.end);
  $("stat").textContent = recent.length
    ? recent.length +
      " readings · " +
      pct(recent[0].left) +
      " → " +
      pct(recent.at(-1).left) +
      " left" +
      (forecast ? " · " + forecast.rate.toFixed(1) + " pts/hr" : "")
    : "No recent readings";
  const days = new Map();
  for (const p of points) {
    const label = new Date(p.at).toLocaleDateString();
    const entry = days.get(label) || { count: 0, min: 100 };
    entry.count++;
    entry.min = Math.min(entry.min, p.left);
    days.set(label, entry);
  }
  $("records").textContent = Array.from(
    days,
    ([d, e]) => d + " · " + e.count + " readings · low " + pct(e.min),
  )
    .reverse()
    .join("\n");
  $("erase").disabled = !points.length;
}
function samplePoint(p, notify = true) {
  points = Logic.record(points, p);
  if (!notify) return;
  const result = Logic.alerts(sent, p, p.at, pref);
  sent = result.state;
  save("alert-window", sent);
  const level = result.events.at(-1);
  if (level !== undefined) {
    const message =
      level === "reset"
        ? "Session reset confirmed."
        : "Session reached " + level + "% remaining.";
    $("notice").textContent = message;
    if (api) api.notify(level);
    else {
      $("demoAlert").textContent = message;
      $("demoAlert").hidden = false;
    }
  }
}
function receive(payload) {
  latest = payload;
  limits = Logic.normalize(payload.data);
  session = limits.find((l) => l.session);
  if (payload.auth) {
    points = [];
    sent = null;
    save("alert-window", null);
    details = "";
  }
  if (payload.ok && session?.end && session.left != null) {
    samplePoint({
      at: payload.fetchedAt,
      end: session.end,
      left: session.left,
    });
  }
  persist();
  if (payload.auth) {
    pref.compact = false;
    panel = -1;
    $("panel").hidden = true;
  }
  if (panel === 2) historyView();
  render();
}
function meter(l, classic, used) {
  let b = rows.get(l.key);
  if (!b) {
    b = document.createElement("button");
    b.className = "meter";
    b.innerHTML =
      '<div class="line"><strong></strong><span></span><b></b></div><div class="rail"><div class="fill"></div></div><div class="marker"></div>';
    b.onclick = () => toggleDetail(l.key);
    rows.set(l.key, b);
    if (l.session) $("rows").prepend(b);
    else $("rows").append(b);
  }
  const label = l.session
    ? "Session (5h)"
    : l.scoped && l.name !== "Model limit"
      ? l.name + " limit"
      : l.name;
  const value = l.left == null ? 0 : used ? 100 - l.left : l.left;
  const pace =
    l.weekly && l.end
      ? Math.max(0, Math.min(100, (100 * (l.end - Date.now())) / week))
      : null;
  const tone =
    l.left == null
      ? "#8290a0"
      : l.left <= 10
        ? "#ff907b"
        : l.left < (classic ? 30 : (pace ?? 20))
          ? "#ffbd80"
          : "#91d8c2";
  b.style.setProperty("--tone", tone);
  text(b.querySelector("strong"), label);
  text(
    b.querySelector("b"),
    pct(l.left, used) + (l.left == null ? "" : used ? " used" : " left"),
  );
  b.querySelector(".fill").style.width = value + "%";
  const mark = b.querySelector(".marker");
  mark.hidden = pace == null || l.left == null;
  mark.style.left = (used ? 100 - pace : pace) + "%";
  b.title = label + (l.end ? " · " + shortDate(l.end) : "");
  b.setAttribute("aria-expanded", details === l.key);
}
function previewForecast() {
  if (latest.stale || !latest.ok)
    return latest.code === "HTTP_429"
      ? "Rate limited · retry scheduled"
      : "Forecast paused";
  if (!session?.end || session.left == null)
    return "Session estimate unavailable";
  if (session.left === 0) return "Session limit reached";
  const f = Logic.forecast(points, Date.now(), session.end);
  if (!f) return "Waiting for a recent usage trend";
  return f.minutes > 0
    ? "Likely to run out " + f.minutes + " min before reset"
    : "At this pace, within the session limit";
}
function describe() {
  const l = limits.find((l) => l.key === details);
  if (l) {
    let desc =
      (l.scoped ? "Weekly model limit · " : "") +
      l.name +
      (l.end ? " · resets " + shortDate(l.end) : "");
    if (l.weekly && l.end && l.left != null) {
      const elapsed = Math.max(
        0,
        Math.min(100, 100 - (100 * (l.end - Date.now())) / week),
      );
      const diff = Math.round(100 - l.left - elapsed);
      desc +=
        "\n" +
        pct(l.left, true) +
        " used with " +
        Math.round(elapsed) +
        "% of the week elapsed. " +
        (diff
          ? Math.abs(diff) +
            " pts " +
            (diff > 0 ? "over" : "under") +
            " even pace."
          : "On pace.");
    }
    return desc;
  }
  if (details === "sun")
    return "The sun tracks five hours of session time. Select the percentage to switch between left and used. Select the clock for local reset time.";
  const f = Logic.forecast(points, Date.now(), session?.end);
  return latest.ok && f
    ? "Estimated from the last " +
        f.span +
        " minutes at " +
        f.rate.toFixed(1) +
        " percentage points per hour. " +
        (f.minutes > 0 ? "Estimated limit at " + clock(f.at) + ". " : "") +
        "Your pace can change."
    : "Forecasts need three fresh readings over at least ten minutes, with measurable use in the same session. No forecasts while offline.";
}

function sessionBars(left, used) {
  const amount = left == null ? null : used ? 100 - left : left;
  for (const bar of document.querySelectorAll(".sessionBar")) {
    bar.hidden = amount === null;
    if (bar.hidden) continue;
    const label = pct(left, used) + (used ? " used" : " left");
    bar.setAttribute("aria-valuenow", String(amount));
    bar.setAttribute("aria-valuetext", label);
    bar.title = "5-hour session · " + label;
    bar.style.setProperty("--tone", left <= 10 ? "#ff8775" : "var(--peach)");
    bar.firstElementChild.style.width = amount + "%";
  }
}
function render() {
  const classic = pref.layout === "Classic",
    compact = pref.compact;
  $("widget").classList.toggle("classic", classic);
  $("widget").classList.toggle("mono", !classic && pref.theme === "Mono");
  $("widget").classList.toggle("offline", !!latest.stale);
  $("full").hidden = compact || panel >= 0;
  $("mini").hidden = !compact || panel >= 0;
  $("classic").textContent = classic ? "Sundial" : "Classic";
  $("flip").textContent = compact ? "Expand" : "Compact";
  $("plan").textContent = String(latest.plan || "");
  $("login").hidden = !latest.auth;
  $("banner").hidden = !!latest.ok && !!limits.length;
  $("banner").textContent = latest.stale
    ? "Last known limits · " + latest.message
    : latest.message || (latest.ok ? "No limits reported" : "Checking usage…");
  const left = session?.left;
  sessionBars(left, classic || pref.used);
  const v = pct(left, pref.used);
  if ($("value").dataset.v !== v) {
    $("value").dataset.v = v;
    $("value").innerHTML = v.replace("%", "<small>%</small>");
  }
  text($("sense"), left == null ? "" : pref.used ? "used" : "left");
  $("number").style.color = left != null && left <= 10 ? "#ffb586" : "";
  const show = limits.filter((l) => classic || !l.session);
  for (const [key, b] of rows)
    if (!show.some((l) => l.key === key)) {
      b.remove();
      rows.delete(key);
    }
  for (const l of show) meter(l, classic, classic || pref.used);
  text(
    $("small"),
    "5h  " +
      pct(left, classic || pref.used) +
      (left == null ? "" : classic || pref.used ? " used" : " left"),
  );
  const weekly = limits.find((l) => l.overall);
  text(
    $("limiting"),
    weekly ? "Week " + pct(weekly.left, classic || pref.used) : "",
  );
  $("limiting").title = "Weekly allowance across all models";
  $("pace").hidden = latest.auth || !limits.length;
  $("pace").setAttribute("aria-expanded", !!details);
  $("info").hidden = !details;
  if (details) text($("info"), describe());
  settings();
  tick();
}
$("pace").innerHTML = icon("chart") + "<span></span>" + icon("right");
$("countdown").innerHTML = icon("clock") + "<span></span>";
function tick() {
  const now = Date.now();
  if (limits.some((l) => !l.expired && l.end && l.end <= now)) {
    limits = Logic.normalize(latest.data, now);
    session = limits.find((l) => l.session);
    render();
    return;
  }
  const age = Math.max(0, Math.floor((now - latest.fetchedAt) / 1000));
  const ageText =
    age < 5
      ? "just now"
      : age < 60
        ? age + "s ago"
        : Math.floor(age / 60) + "m ago";
  const wait = Math.max(0, Math.ceil((latest.retry - now) / 1000));
  text(
    $("age"),
    latest.retry && wait
      ? "Retry in " + wait + "s" + (latest.stale ? " · " + ageText : "")
      : latest.fetchedAt
        ? "Updated " + ageText
        : latest.message || "Checking…",
  );
  $("refresh").disabled = wait > 0;
  $("age").title = latest.fetchedAt
    ? "Last reading " + new Date(latest.fetchedAt).toLocaleString()
    : "";
  const time = remaining(session?.end);
  text(
    $("countdown").querySelector("span"),
    session?.end && !session.expired
      ? (pref.absolute ? "Resets at " : "Resets in ") + time
      : time,
  );
  text($("shortTime"), latest.stale ? "Stale" : remaining(session?.end, true));
  for (const l of limits) {
    const row = rows.get(l.key);
    if (row)
      text(
        row.querySelector(".line span"),
        (l.weekly && pref.layout !== "Classic" ? "Weekly · " : "") +
          remaining(l.end, !l.session),
      );
  }
  text($("pace").querySelector("span"), previewForecast());
  if (details === "forecast") text($("info"), describe());
  const t = session?.end
    ? Math.max(0, Math.min(1, 1 - (session.end - now) / (5 * hour)))
    : 0;
  const key = [
    pref.theme,
    Math.floor(t * 300),
    latest.stale,
    session?.end,
  ].join(":");
  if (key !== artKey) {
    artKey = key;
    landscape(t, latest.stale, pref.theme);
    $("sky").style.opacity = session?.end ? "1" : ".3";
  }
  if (
    points.length &&
    points[0].at < now - (pref.days ? pref.days * 24 : 1) * hour
  ) {
    persist();
    if (panel === 2) historyView();
  }
}
function flip() {
  pref.compact = !pref.compact;
  persist();
  openPage(-1);
}
$("miniDesign").onclick = $("settings").onclick = () => {
  openPage(0);
  $("themes")
    .querySelector('[aria-pressed="true"]')
    ?.focus({ preventScroll: true });
};
$("bell").onclick = () => openPage(1);
$("history").onclick = () => openPage(2);
$("back").onclick = () => openPage(-1);
Array.from($("tabs").children).forEach(
  (b, i) => (b.onclick = () => openPage(i)),
);
$("pace").onclick = () => toggleDetail(details ? details : "forecast");
$("sunTarget").onclick = () => toggleDetail("sun");
$("number").onclick = () => {
  pref.used = !pref.used;
  persist();
  render();
};
$("countdown").onclick = () => {
  pref.absolute = !pref.absolute;
  persist();
  tick();
};
$("expand").onclick = $("collapse").onclick = $("flip").onclick = flip;
$("hide").onclick = () => api?.hide();
$("refresh").onclick = () => api?.refresh();

$("classic").onclick = () => {
  pref.layout = pref.layout === "Classic" ? "Sundial" : "Classic";
  persist();
  openPage(-1);
};
$("erase").onclick = () => {
  points = [];
  persist();
  historyView();
  render();
};
$("days").onchange = () => {
  pref.days = +$("days").value;
  persist();
  historyView();
};
$("alerts").onchange = () => {
  pref.levels = Array.from(
    document.querySelectorAll(".checks input:checked"),
    (c) => Number(c.value),
  );
  for (const id of ["reset", "quiet"]) pref[id] = $(id).checked;
  for (const id of ["from", "to"]) if ($(id).value) pref[id] = $(id).value;
  persist();
  settings();
};
$("testAlert").onclick = () => {
  $("notice").textContent = Logic.quiet(new Date(), pref)
    ? "Muted during quiet hours."
    : pref.levels.length
      ? "Preview · " + pref.levels[0] + "% of this session remains."
      : pref.reset
        ? "Preview · Session reset confirmed."
        : "Choose a notification above.";
};
$("sign").onclick = async () => {
  $("sign").disabled = true;
  try {
    await api.authStart();
    $("step").hidden = false;
    $("code").focus();
    $("message").textContent = "Paste the sign-in code from your browser.";
  } catch {
    $("message").textContent = "Could not start sign-in. Try again.";
  } finally {
    $("sign").disabled = false;
  }
};
async function submit() {
  if (!$("code").value.trim() || $("submit").disabled) return;
  $("submit").disabled = true;
  try {
    const res = await api.authSubmit($("code").value.trim());
    if (!res.ok) throw Error();
    $("message").textContent = "";
    $("step").hidden = true;
  } catch {
    $("message").textContent = "Sign-in failed. Restart sign-in and try again.";
  } finally {
    $("submit").disabled = false;
    $("code").value = "";
  }
}
$("submit").onclick = submit;
$("code").onkeydown = (e) => {
  if (e.key === "Enter") submit();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    details = "";
    openPage(-1);
  }
  if (
    e.key.toLowerCase() === "c" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.repeat &&
    !e.target.matches("input,select")
  )
    flip();
});
if (api) {
  new ResizeObserver(() =>
    api.resize(
      Math.ceil($("widget").getBoundingClientRect().height) + 12,
      pref.layout === "Classic" ? 310 : 340,
    ),
  ).observe($("widget"));
  api.onUsage(receive);
  render();
}
setInterval(tick, 1000);
