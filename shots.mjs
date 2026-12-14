// shots.mjs — render Dusk Catch's 4 screenshots with headless Chrome.
// Serves game/, opens each seeded ?shot= view (real game states staged by the
// game's own code), waits for the scene to settle, saves JPEGs to screenshots/.
// Run from the repo root:  node shots.mjs
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const requireShot = createRequire("/home/hatch/workspace/makefun/shot/node_modules/playwright-core/index.js");
const { chromium } = requireShot("playwright-core");

const HERE = fileURLToPath(new URL(".", import.meta.url));
const GAME_DIR = join(HERE, "game");
const SHOTS_DIR = join(HERE, "screenshots");
const CHROME = "/home/hatch/workspace/makefun/shot/chrome/chrome-headless-shell-linux64/chrome-headless-shell";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

// Cover first by name: perfect-hook fight at golden hour with basket log,
// quests, spots and bait all on screen; then the bite moment at Lotus Lake,
// the harbor market, and the species dex over Blue Reef.
const VIEWS = [
  { file: "01-cover.jpg", path: "/index.html?shot=cover&seed=7" },
  { file: "02-bite.jpg", path: "/index.html?shot=play&seed=7" },
  { file: "03-market.jpg", path: "/index.html?shot=shop&seed=7" },
  { file: "04-dex.jpg", path: "/index.html?shot=dex&seed=7" },
];

function serveFile(res, filePath) {
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
  createReadStream(filePath).pipe(res);
}

async function main() {
  mkdirSync(SHOTS_DIR, { recursive: true });
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const rel = url.pathname === "/" ? "/index.html" : url.pathname;
    serveFile(res, join(GAME_DIR, decodeURIComponent(rel)));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  for (const view of VIEWS) {
    await page.goto(`http://127.0.0.1:${port}${view.path}`, { waitUntil: "load" });
    await page.waitForTimeout(1400);
    await page.screenshot({ path: join(SHOTS_DIR, view.file), type: "jpeg", quality: 86 });
    const size = statSync(join(SHOTS_DIR, view.file)).size;
    console.log(`${view.file}: ${size} bytes`);
  }
  await browser.close();
  server.close();
  if (errors.length) {
    console.error("PAGE ERRORS:\n" + errors.join("\n"));
    process.exitCode = 1;
  } else {
    console.log("no page errors");
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
