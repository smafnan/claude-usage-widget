document.body.classList.add("sample");
$("hide").hidden = true;
$("demoAlert").hidden = true;
const scenarios = ["normal", "low", "offline", "reset", "missing"];
for (const [id, label] of Object.entries(names))
  $("environment").add(new Option(label, id));
$("environment").onchange = () => {
  pref.theme = $("environment").value;
  pref.layout = "Sundial";
  openPage(-1);
};
function simulate(id) {
  const now = Date.now(),
    low = id === "low",
    stale = id === "offline",
    reset = id === "reset";
  const at = now - (stale ? 480000 : 8000),
    end =
      activeDemo === id && session?.end > now
        ? session.end
        : reset
          ? now + 5 * hour
          : now + (low ? 17 : 114) * minute;
  const left = reset ? 100 : low ? 8 : 62;
  const weekly = new Date(now + 74 * hour + 4 * minute).toISOString();
  const data = {
    limits:
      id === "missing"
        ? []
        : [
            {
              kind: "session",
              percent: 100 - left,
              resets_at: new Date(end).toISOString(),
            },
            { kind: "weekly_all", percent: low ? 71 : 44, resets_at: weekly },
            {
              kind: "weekly_scoped",
              percent: low ? 96 : 69,
              resets_at: weekly,
              scope: { model: { display_name: "Sonnet" } },
            },
          ],
  };
  $("demoAlert").hidden = true;
  if (activeDemo !== id) {
    points = [];
    sent = reset ? { end: at - 1000, sent: [] } : null;
    if (!reset && id !== "missing") {
      for (let i = 6; i >= 1; i--)
        points.push({
          end,
          left: left + (low ? i * 4 : [0, 5, 6, 14, 19, 20, 25.8][i]),
          at: at - i * 5 * minute,
        });
    }
  }
  activeDemo = id;
  details = "";
  Array.from(document.querySelector(".lab").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", scenarios[i] === id),
  );
  receive({
    data,
    plan: "Pro",
    ok: !stale,
    stale,
    fetchedAt: at,
    ...(stale ? { message: "Offline", retry: now + 30000 } : {}),
  });
}
Array.from(document.querySelector(".lab").children).forEach(
  (b, i) =>
    (b.onclick = () => {
      openPage(-1);
      simulate(scenarios[i]);
    }),
);
$("refresh").onclick = () => simulate("normal");
const preset = location.hash.slice(1).split("-");
if (preset.includes("classic")) pref.layout = "Classic";
if (preset.includes("compact")) pref.compact = true;
pref.theme = preset.find((t) => names[t]) || "Mountain";
simulate(preset.find((s) => scenarios.includes(s)) || "normal");
if (preset.includes("history")) openPage(2);
if (preset.includes("alerts")) openPage(1);
if (preset.includes("themes")) openPage(0);
