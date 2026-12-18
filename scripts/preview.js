// Produce an offline sample without Electron or credentials.
const fs = require("node:fs");
const path = require("node:path");
const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const out = path.resolve(process.argv[2] || "dist/Sundial.html");
const logo = fs
  .readFileSync(path.join(__dirname, "../assets/tray.png"))
  .toString("base64");
const html = read("renderer/index.html")
  .replace("../assets/tray.png", "data:image/png;base64," + logo)
  .replace("script-src 'self'", "script-src 'unsafe-inline'")
  .replace("style-src 'self'", "style-src")
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => "<style>" + read("renderer/style.css") + "</style>",
  )
  .replace(
    /<script src="([a-z]+\.js)"><\/script>/g,
    (_, file) => "<script>" + read("renderer/" + file) + "</script>",
  )
  .replace(
    "</body>",
    () => "<script>" + read("scripts/demo.js") + "</script></body>",
  );
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
