// Render a single vector master at packaging sizes with the project's Electron.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const asset = (name) => path.join(__dirname, "..", "assets", name);

app.disableHardwareAcceleration();
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true },
    });
    await win.loadURL("about:blank");
    const svg = fs.readFileSync(asset("sundial.svg")).toString("base64");
    for (const [file, size] of [
      ["icon.png", 1024],
      ["tray.png", 64],
    ]) {
      const png = await win.webContents.executeJavaScript(`(async () => {
      const image = new Image();
      image.src = "data:image/svg+xml;base64,${svg}";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = ${size};
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(image,0,0,${size},${size});
      return canvas.toDataURL("image/png").split(",")[1];
    })()`);
      fs.writeFileSync(asset(file), Buffer.from(png, "base64"));
    }
    app.quit();
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
