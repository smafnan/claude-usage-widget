function landscape(t, offline, theme, canvas = $("sky")) {
  const c = canvas.getContext("2d");
  c.setTransform(3, 0, 0, 3, 0, 0);
  let seed = 137;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const disk = (x, y, r, col) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  };
  function stroke(x, y, X, Y, col, w = 0.6) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function poly(p, col) {
    c.beginPath();
    p.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  const grad = c.createLinearGradient(0, 0, 0, 210);
  const palettes = {
    Japan: ["#20203a", "#594663", "#e38c92", "#ffd59e"],
    Aurora: ["#08172d", "#144059", "#387c86", "#c8ebd6"],
    Neon: ["#110f30", "#401c68", "#ad337c", "#ff8f79"],
    Mono: ["#13161d", "#262b34", "#444b54", "#6a737b"],
  };
  const sky = offline
    ? ["#192433", "#39465e", "#8492a5", "#b3a49c"]
    : palettes[theme] || ["#172132", "#393650", "#b06363", "#ffb56e"];
  sky.forEach((v, i) => grad.addColorStop([0, 0.36, 0.64, 0.86][i], v));
  rect(0, 0, 370, 224, grad);
  const haze = c.createLinearGradient(0, 0, 330, 0);
  haze.addColorStop(0, "#172030ec");
  haze.addColorStop(0.4, "#1b2131bd");
  haze.addColorStop(0.78, "#20233800");
  rect(0, 0, 370, 224, haze);
  for (let i = 0; i < 110; i++) {
    let x = rand() * 370,
      y = rand() * 121;
    if (y < 48 || (x < 170 && y > 50)) continue;
    disk(x, y, 0.18 + rand() * 0.54, "rgba(255,236,208," + rand() * 0.74 + ")");
  }
  for (let [x, y] of [
    [196, 58],
    [329, 70],
    [155, 26],
    [232, 117],
  ]) {
    stroke(x, y - 2, x, y + 2, "#fff4d6");
    stroke(x - 2, y, x + 2, y, "#fff4d6");
  }
  for (let i = 0; i < 42; i++) {
    let x = 170 + rand() * 210,
      y = 119 + rand() * 51;
    rect(x, y, rand() * 37, 0.5 + rand() * 0.75, "#ffe0b630");
  }
  if (theme === "Aurora") {
    c.save();
    c.globalCompositeOperation = "screen";
    for (let k = 0; k < 3; k++)
      for (let x = 60; x < 370; x++) {
        const base =
          83 + Math.sin(x / 34 + k) * 14 + Math.sin(x / 19) * 8 + k * 15;
        const band = c.createLinearGradient(x, base - 62, x, base + 9);
        band.addColorStop(0, "#38329000");
        band.addColorStop(0.48, "#3f7ea333");
        band.addColorStop(0.85, ["#51dfcc", "#51ffa9", "#7864ed"][k]);
        band.addColorStop(1, "#51ffb000");
        c.globalAlpha =
          Math.max(0, Math.min(1, (x - 100) / 100)) * (0.28 + 0.27 * rand());
        rect(x, base - 62, 1.2, 72, band);
      }
    c.restore();
  }
  const pos = (p) => [190 + 156 * p, 150 - 77 * Math.sin(p * Math.PI)];
  c.beginPath();
  for (let i = 0; i <= 100; i++) c.lineTo(...pos(i / 100));
  c.lineWidth = 1;
  c.setLineDash([2, 4]);
  c.strokeStyle = "#fff1ce91";
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  for (let i = 0; i < t * 100; i++) c.lineTo(...pos(i / 100));
  c.lineTo(...pos(t));
  c.strokeStyle = "#ffdbad";
  c.lineWidth = 1.35;
  c.stroke();
  for (let i = 0; i <= 5; i++) disk(...pos(i / 5), 1.8, "#ffe1b6");
  if (canvas === $("sky")) $("orb").setAttribute("cx", 2 + 40 * t);
  if (canvas === $("sky")) $("orb").setAttribute("cy", 25 - 70 * t * (1 - t));
  if (theme === "Mono") {
    for (let i = 0; i < 27; i++) {
      c.beginPath();
      for (let x = 0; x <= 370; x++)
        c.lineTo(
          x,
          161 + i * 2.8 + Math.sin(x / 29 + i / 8) * 12 + Math.sin(x / 15) * 6,
        );
      c.strokeStyle = "#dadae685";
      c.lineWidth = 0.65;
      c.stroke();
    }
  }
  let [sx, sy] = pos(t);
  const light = c.createRadialGradient(sx, sy, 4, sx, sy, 53);
  light.addColorStop(0, "#ffbd68ee");
  light.addColorStop(0.44, "#ff995336");
  light.addColorStop(1, "#ff904200");
  disk(sx, sy, 53, light);
  disk(sx, sy, 11.8, "#fff1ba");
  disk(sx, sy, 10.3, "#ffe2a0");
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    stroke(
      sx + Math.cos(a) * 14,
      sy + Math.sin(a) * 14,
      sx + Math.cos(a) * (i % 2 ? 16 : 19),
      sy + Math.sin(a) * (i % 2 ? 16 : 19),
      "#ffedb5bf",
      0.65,
    );
  }
  if (theme === "Mono") {
    rect(0, 219, 370, 6, "#151c28");
    return;
  }
  if (theme === "Neon") {
    for (let k = 0; k < 3; k++)
      for (let x = 0; x <= 370; ) {
        let w = 6 + rand() * 20,
          y = 125 + rand() * 33 + k * 18 + (x < 178 ? 43 : 0);
        if (x > 318) y -= rand() * 60;
        const tint = rand() > 0.5 ? "#f833b9" : "#59f8ff";
        rect(x, y, w, 224 - y, ["#592857", "#33214c", "#171831"][k]);
        rect(x, y, 1, 224 - y, tint + "83");
        rect(x, y, w, 1, tint + "ab");
        if (rand() > 0.65) {
          stroke(x + w / 2, y, x + w / 2, y - 12, "#472245", 1.8);
          disk(x + w / 2, y - 12, 1, "#ff679d");
        }
        for (let j = 2; j < w - 2; j += 4)
          for (let i = y + 4; i < 211; i += 5)
            if (rand() > 0.58) rect(x + j, i, 2.2, 1.3, tint + "ad");
        x += w + rand() * 3;
      }
    for (let i = 0; i < 4; i++) {
      stroke(
        0,
        192 + i * 2,
        370,
        185 + i * 2,
        ["#23d6fc", "#151c28", "#ff58c8", "#161332"][i],
        1.7,
      );
    }
    for (let i = 0; i < 9; i++) rect(i * 49, 196, 4, 26, "#151629");
    for (let i = 0; i < 6; i++) rect(235 + i * 7, 187, 5, 1.7, "#fff2ad");
    let fade = c.createLinearGradient(0, 189, 0, 222);
    fade.addColorStop(0, "#151c2800");
    fade.addColorStop(1, "#151c28");
    rect(0, 189, 370, 36, fade);
    return;
  }
  function ridge(points, color, noise = 1) {
    let all = [[0, 225]];
    for (let j = 1; j < points.length; j++) {
      const [a, b] = points[j - 1],
        [x, y] = points[j];
      for (let i = a; i < x; i += 1)
        all.push([
          i,
          b + ((y - b) * (i - a)) / (x - a) + noise * (rand() - 0.5),
        ]);
    }
    poly([...all, [371, points.at(-1)[1]], [371, 225]], color);
  }
  ridge(
    [
      [0, 153],
      [90, 172],
      [165, 158],
      [182, 161],
      [215, 139],
      [224, 143],
      [247, 129],
      [261, 141],
      [270, 138],
      [292, 153],
      [312, 149],
      [360, 126],
      [370, 124],
    ],
    "#905560",
    2.2,
  );
  ridge(
    [
      [0, 150],
      [52, 167],
      [92, 176],
      [157, 166],
      [172, 173],
      [213, 155],
      [236, 160],
      [257, 152],
      [271, 157],
      [325, 131],
      [344, 138],
      [370, 119],
    ],
    "#5f4559",
    2,
  );
  ridge(
    [
      [0, 161],
      [44, 166],
      [108, 178],
      [154, 172],
      [186, 167],
      [211, 172],
      [262, 162],
      [311, 157],
      [349, 142],
      [370, 134],
    ],
    "#44384e",
    1.6,
  );
  if (theme === "Japan") {
    poly(
      [
        [116, 172],
        [192, 144],
        [227, 111],
        [236, 111],
        [280, 148],
        [330, 175],
      ],
      "#594268",
    );
    poly(
      [
        [198, 138],
        [227, 111],
        [236, 111],
        [265, 136],
        [243, 127],
        [249, 136],
        [232, 124],
        [221, 137],
        [221, 127],
      ],
      "#ffdece",
    );
  }
  const water = c.createLinearGradient(0, 171, 0, 210);
  water.addColorStop(0, theme === "Aurora" ? "#9cd9ca" : "#ef926f");
  water.addColorStop(1, "#403a50");
  rect(0, 172, 370, 45, water);
  for (let i = 0; i < 240; i++) {
    let x = rand() * 370,
      y = 172 + rand() * 39;
    rect(
      x,
      y,
      rand() * 15,
      0.3 + rand(),
      Math.abs(x - 247) < rand() * 32 ? "#ffdd9cb0" : "#2a304351",
    );
  }
  function pine(x, y, h, col) {
    stroke(x, y, x, y - h, col, h / 32);
    for (let i = 0; i < 10; i++) {
      let k = i / 10,
        w = (0.025 + 0.155 * k) * h,
        u = y - h + k * h * 0.82;
      poly(
        [
          [x, u],
          [x - w * (0.65 + rand() * 0.55), u + h * 0.23],
          [x, u + h * 0.19],
          [x + w * (0.66 + rand() * 0.52), u + h * 0.23],
        ],
        col,
      );
    }
  }
  ridge(
    [
      [0, 145],
      [38, 159],
      [66, 165],
      [99, 173],
      [145, 182],
      [194, 188],
      [218, 193],
      [0 + 370, 218],
    ],
    "#292c41",
  );
  ridge(
    [
      [0, 217],
      [203, 211],
      [291, 184],
      [314, 172],
      [370, 154],
    ],
    "#24283a",
  );
  for (let i = 0; i < 120; i++) {
    let x = rand() * 189;
    pine(x, 162 + x * 0.16, 4 + rand() * Math.max(5, 12 - x * 0.12), "#282c40");
  }
  for (let i = 0; i < 75; i++) {
    let x = 296 + rand() * 77;
    pine(x, 185 - (x - 296) * 0.41, 5 + rand() * (x - 290) * 0.42, "#24283a");
  }
  const dark = "#151c28";
  ridge(
    [
      [0, 167],
      [36, 178],
      [105, 191],
      [139, 191],
      [184, 201],
      [242, 210],
      [303, 193],
      [370, 163],
    ],
    dark,
    2.8,
  );
  for (let i = 0; i < 95; i++) {
    let x = rand() * 175;
    pine(x, 175 + x * 0.16, 6 + rand() * 15, dark);
  }
  for (let i = 0; i < 54; i++) {
    let x = 285 + rand() * 88;
    pine(x, 211 - (x - 285) * 0.49, 5 + rand() * (x - 280) * 0.45, dark);
  }
  for (let [x, y, h] of [
    [5, 183, 61],
    [28, 185, 24],
    [62, 193, 23],
    [365, 177, 58],
    [346, 182, 46],
    [319, 196, 35],
    [154, 200, 25],
  ])
    pine(x, y, h, dark);
  poly(
    [
      [103, 191],
      [103, 179],
      [114, 170],
      [125, 180],
      [125, 193],
    ],
    dark,
  );
  rect(122, 180, 15, 13, dark);
  poly(
    [
      [114, 170],
      [129, 170],
      [140, 181],
      [124, 181],
    ],
    "#211e2a",
  );
  rect(127, 166, 2.8, 9, dark);
  for (let x of [110, 114, 125, 130]) rect(x, 182, 2.7, 4, "#ffd48a");
  for (let i = 0; i < 85; i++) {
    let k = i / 85;
    disk(
      128 + 12 * k + Math.sin(k * 7) * 2,
      166 - 17 * k,
      rand() * 1.8,
      "#ffd7a511",
    );
  }
  if (theme === "Japan") {
    for (let i = 0; i < 2; i++) {
      rect(267 + i * 30, 150, 4, 54, "#301c33");
      rect(268 + i * 30, 153, 1, 41, "#fc795c");
    }
    rect(260, 157, 53, 3, "#431d2b");
    poly(
      [
        [252, 143],
        [269, 147],
        [300, 147],
        [316, 143],
        [311, 150],
        [292, 152],
        [262, 151],
      ],
      "#301c33",
    );
    rect(261, 151, 46, 2, "#e87257");
    rect(283, 151, 3, 9, "#38182a");
    stroke(372, 76, 331, 122, "#332135", 4);
    for (let j = 0; j < 15; j++) {
      const x = 322 + rand() * 60,
        y = 83 + rand() * 52;
      stroke(x, y, 367, 93, "#312033", 1.5);
      for (let k = 0; k < 32; k++)
        disk(
          x + rand() * 21 - 11,
          y + rand() * 14 - 7,
          rand() * 2.9,
          ["#faafb5", "#cc728c", "#8c4b6b", "#ffced6"][k % 4],
        );
    }
    for (let j = 0; j < 29; j++)
      rect(145 + rand() * 210, 68 + rand() * 110, 2.4, 1.4, "#ffcbb7");
  }
  for (let i = 0; i < 19000; i++) {
    let x = rand() * 370,
      y = rand() * 209;
    rect(x, y, 0.48, 0.42, rand() > 0.5 ? "#ffe9b817" : "#21162920");
  }
}
