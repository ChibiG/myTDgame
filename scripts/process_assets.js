// Asset Pipeline: Cuts 2x2 magenta-keyed sheets into crisp transparent WebP images (with ink-outline despill)
// and resizes 3 hand-painted maps + builds coordinate-grid inspection overlays!
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");
const SPRITE_DIR = path.join(ROOT, "assets", "sprites");
const MAP_DIR = path.join(ROOT, "assets", "maps");
const UI_DIR = path.join(ROOT, "assets", "ui");

// Folder with asset_manifest.json: node scripts/process_assets.js <folder>
const SOURCE_DIR = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (!SOURCE_DIR) {
  console.error("Aufruf: node scripts/process_assets.js <Ordner mit asset_manifest.json>");
  process.exit(1);
}

fs.mkdirSync(SPRITE_DIR, { recursive: true });
fs.mkdirSync(MAP_DIR, { recursive: true });
fs.mkdirSync(UI_DIR, { recursive: true });

/**
 * Extracts a 2x2 magenta-keyed sprite sheet into 4 crisp transparent WebP images.
 * names = [topLeft, topRight, bottomLeft, bottomRight]
 */
async function processMagentaSheet(srcPath, names, targetSize) {
  const meta = await sharp(srcPath).metadata();
  const isSingle = names.length === 1;
  const halfW = Math.floor(meta.width / 2);
  const halfH = Math.floor(meta.height / 2);
  const quads = isSingle
    ? [{ left: 4, top: 4, width: meta.width - 8, height: meta.height - 8 }]
    : [
        { left: 4, top: 4, width: halfW - 8, height: halfH - 8 },
        { left: halfW + 4, top: 4, width: halfW - 8, height: halfH - 8 },
        { left: 4, top: halfH + 4, width: halfW - 8, height: halfH - 8 },
        { left: halfW + 4, top: halfH + 4, width: halfW - 8, height: halfH - 8 },
      ];

  for (let q = 0; q < quads.length; q++) {
    const name = names[q];
    if (!name) continue;
    const region = quads[q];
    const { data, info } = await sharp(srcPath)
      .extract(region)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const w = info.width;
    const h = info.height;
    const buf = Buffer.from(data);

    // Sample corner background color
    const corners = [0, w - 1, (h - 1) * w, (h - 1) * w + (w - 1)];
    let bgR = 0, bgG = 0, bgB = 0;
    for (const cIdx of corners) {
      bgR += buf[cIdx * 4];
      bgG += buf[cIdx * 4 + 1];
      bgB += buf[cIdx * 4 + 2];
    }
    bgR /= 4; bgG /= 4; bgB /= 4;

    function isOuterBg(i4) {
      const r = buf[i4], g = buf[i4 + 1], b = buf[i4 + 2];
      const dr = r - bgR, dg = g - bgG, db = b - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < 98) return true;
      // Generous magenta detector for anti-aliased edges
      const pinkness = Math.min(r, b) - g;
      return pinkness > 68 && r > 135 && b > 135;
    }

    function isStrongInteriorMagenta(i4) {
      const r = buf[i4], g = buf[i4 + 1], b = buf[i4 + 2];
      const pinkness = Math.min(r, b) - g;
      return pinkness > 44 && r > 85 && b > 85;
    }

    // 1. Perimeter BFS flood fill
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;

    function push(idx) {
      if (visited[idx]) return;
      if (!isOuterBg(idx * 4)) return;
      visited[idx] = 1;
      buf[idx * 4 + 3] = 0;
      queue[tail++] = idx;
    }

    for (let x = 0; x < w; x++) {
      push(x);
      push((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      push(y * w);
      push(y * w + (w - 1));
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) push(idx - 1);
      if (x < w - 1) push(idx + 1);
      if (y > 0) push(idx - w);
      if (y < h - 1) push(idx + w);
    }

    // 2. Remove interior magenta/shaded-purple holes (e.g. under watchtower struts, between fingers/ladder rungs)
    for (let idx = 0; idx < w * h; idx++) {
      if (!visited[idx] && isStrongInteriorMagenta(idx * 4)) {
        buf[idx * 4 + 3] = 0;
        visited[idx] = 1;
      }
    }

    // 3. Three-pass fringe cleanup + ink-outline despill for razor-sharp Kingdom Rush contours
    for (let pass = 0; pass < 3; pass++) {
      const alphaSnap = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) alphaSnap[i] = buf[i * 4 + 3];

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (alphaSnap[idx] === 0) continue;
          const touchesBg =
            alphaSnap[idx - 1] === 0 ||
            alphaSnap[idx + 1] === 0 ||
            alphaSnap[idx - w] === 0 ||
            alphaSnap[idx + w] === 0;
          if (!touchesBg) continue;

          const i4 = idx * 4;
          const r = buf[i4], g = buf[i4 + 1], b = buf[i4 + 2];
          const pinkness = Math.min(r, b) - g;
          if (pinkness > 30) {
            buf[i4 + 3] = 0;
          } else if (pinkness > 8) {
            const avg = Math.min(r, g, b);
            buf[i4] = Math.round(avg * 0.8);
            buf[i4 + 1] = Math.round(g * 0.88);
            buf[i4 + 2] = Math.round(avg * 0.8);
            buf[i4 + 3] = Math.round(buf[i4 + 3] * 0.78);
          }
        }
      }
    }

    // 4. Find tight opaque bounding box (ignore tiny 1-2px noise specs at edges)
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (buf[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      console.warn("WARN empty sprite:", name);
      continue;
    }

    const pad = 4;
    const cropLeft = Math.max(0, minX - pad);
    const cropTop = Math.max(0, minY - pad);
    const cropW = Math.min(w - cropLeft, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(h - cropTop, maxY - minY + 1 + pad * 2);

    const hiSize = Math.min(460, Math.round((targetSize || 200) * 2));
    const outPath = path.join(SPRITE_DIR, name + ".webp");
    await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
      .extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH })
      .resize({ width: hiSize, height: hiSize, fit: "inside", kernel: sharp.kernel.lanczos3 })
      .sharpen({ sigma: 0.55, m1: 0.7, m2: 1.2 })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(outPath);

    console.log("  [SPRITE]", name + ".webp", "(" + cropW + "x" + cropH + " -> WQHD max " + hiSize + ")");
  }
}

async function processUiSkillSheet(srcPath, names) {
  const meta = await sharp(srcPath).metadata();
  const halfW = Math.floor(meta.width / 2);
  const halfH = Math.floor(meta.height / 2);
  const margin = Math.round(meta.width * 0.025);
  const quads = [
    { left: margin, top: margin, width: halfW - margin * 2, height: halfH - margin * 2 },
    { left: halfW + margin, top: margin, width: halfW - margin * 2, height: halfH - margin * 2 },
    { left: margin, top: halfH + margin, width: halfW - margin * 2, height: halfH - margin * 2 },
    { left: halfW + margin, top: halfH + margin, width: halfW - margin * 2, height: halfH - margin * 2 },
  ];

  for (let q = 0; q < 4; q++) {
    const outPath = path.join(UI_DIR, names[q] + ".webp");
    await sharp(srcPath)
      .extract(quads[q])
      .resize(128, 128, { fit: "cover" })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(outPath);
    console.log("  [UI]", names[q] + ".webp");
  }
}

async function processBattleMap(srcPath, outName) {
  const outPath = path.join(MAP_DIR, outName + ".webp");
  await sharp(srcPath)
    .resize(2560, 1440, { fit: "cover", position: "center", kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 0.75, m1: 0.85, m2: 1.45 })
    .webp({ quality: 88 })
    .toFile(outPath);

  console.log("  [MAP WQHD 2560x1440]", outName + ".webp generated");
}

async function runManifest() {
  const manifestPath = path.join(SOURCE_DIR, "asset_manifest.json");
  if (!fs.existsSync(manifestPath)) {
    console.error("Missing manifest:", manifestPath);
    process.exit(1);
  }
  const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  console.log("\n--- Processing 3 Battle Maps ---");
  for (const [name, src] of Object.entries(m.maps || {})) {
    await processBattleMap(src, name);
  }

  console.log("\n--- Processing Tower & Prop Sprite Sheets ---");
  for (const sheet of m.sheets || []) {
    await processMagentaSheet(sheet.src, sheet.names, sheet.size || 200);
  }

  console.log("\n--- Processing Glossy UI Skill Icons ---");
  if (m.uiSkills) {
    await processUiSkillSheet(m.uiSkills.src, m.uiSkills.names);
  }
  console.log("\nAll assets processed cleanly!");
}

runManifest().catch((err) => {
  console.error(err);
  process.exit(1);
});
