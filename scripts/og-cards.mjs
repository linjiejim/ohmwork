/**
 * Draw every page's share card from one template: public/og/<page path>.png, 1200 × 630.
 *
 * The background, brand and layout are shared; only the text changes, and it comes from the
 * `card` of each page in src/site/seo.ts (kicker, title, summary, meta). The chapter's or tool's
 * icon sits faintly on the right. GitHub Pages has no server to draw a card on request, so each
 * page still gets a file of its own, but nobody designs one by hand: adding a lesson and running
 * this script is all it takes.
 *
 * public/og/manifest.json records what each card says, so `npm test` fails when a title or summary
 * changes and its card wasn't redrawn. Only changed cards are redrawn; --all redraws everything
 * (after changing this template, also bump OG_TEMPLATE in src/site/seo.ts).
 *
 * Uses the installed Google Chrome, headless; no dev server needed.
 *
 *   node scripts/og-cards.mjs [--all]
 */
import fs from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { BookA, Calculator, Shapes } from "lucide-react"
import { chromium } from "playwright-core"
import { CHAPTERS } from "../src/curriculum/curriculum.ts"
import { OG_TEMPLATE, SITE, SITE_PAGES, ogImagePath } from "../src/site/seo.ts"
import { stripLocale } from "../src/i18n/locale.ts"
import { TOOLS, toolPath } from "../src/site/tools.ts"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const pub = join(root, "public")
const manifestFile = join(pub, "og", "manifest.json")
const all = process.argv.includes("--all")

// the brand mark (src/site/Shell.tsx BrandMark, public/favicon.svg)
const WAVE = "M3.5 12H7L8.5 7.5L11.5 16.5L14.5 7.5L16 12H20.5"
const LEVEL_TONE = { 入门: "#1a7f37", 基础: "#0969da", 进阶: "#8a5c00", Beginner: "#1a7f37", Core: "#0969da", Advanced: "#8a5c00" }
const inter = fs.readFileSync(join(root, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")).toString("base64")

/** The faint picture on the right: the chapter's icon for its lessons, the tool's for a tool. */
function iconFor(fullPath) {
  const path = stripLocale(fullPath)
  const chapter = CHAPTERS.find((c) => path === `/learn/${c.id}` || path.startsWith(`/learn/${c.id}/`))
  if (chapter) return chapter.icon
  const tool = TOOLS.find((t) => toolPath(t.id) === path)
  if (tool) return tool.icon
  return { "/tools": Calculator, "/symbols": Shapes, "/glossary": BookA }[path]
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

function cardHtml(page) {
  const { kicker, title, summary, meta = [] } = page.card
  const Icon = iconFor(page.path)
  const icon = Icon ? renderToStaticMarkup(createElement(Icon, { size: 360, strokeWidth: 1.1, color: "#e4e4e4", absoluteStrokeWidth: false })) : ""
  const chips = meta
    .map((m) => (LEVEL_TONE[m] ? `<span class="level" style="--tone:${LEVEL_TONE[m]}">${esc(m)}</span>` : `<span>${esc(m)}</span>`))
    .join('<span class="dot">·</span>')
  return `<!doctype html><html lang="${page.locale === "en" ? "en" : "zh-CN"}"><head><meta charset="utf-8"><style>
@font-face { font-family: "Inter Variable"; font-weight: 100 900; src: url(data:font/woff2;base64,${inter}) format("woff2"); }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; }
body {
  position: relative; overflow: hidden; background: #fff; color: #1a1a1a;
  font-family: "Inter Variable", -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif;
  font-feature-settings: "cv11", "ss01"; -webkit-font-smoothing: antialiased;
}
/* engineering paper, fading out towards the text */
.grid {
  position: absolute; inset: 0;
  background-image: radial-gradient(circle, #d9d9d9 1.4px, transparent 1.6px);
  background-size: 28px 28px; background-position: 14px 14px;
  -webkit-mask-image: linear-gradient(100deg, transparent 38%, #000 78%);
}
.icon { position: absolute; right: 72px; top: 128px; line-height: 0; }
.trace { position: absolute; left: 0; right: 0; bottom: 118px; height: 2px; background: linear-gradient(90deg, transparent, #ededed 20%, #ededed 80%, transparent); }
.frame { position: relative; height: 100%; padding: 64px 80px 60px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 600; letter-spacing: -0.01em; }
main { margin-top: auto; margin-bottom: auto; max-width: 760px; }
.kicker { font-size: 28px; color: #6b6b6b; margin-bottom: 18px; }
h1 { font-size: 80px; line-height: 1.12; font-weight: 650; letter-spacing: -0.02em; }
.summary {
  margin-top: 22px; font-size: 32px; line-height: 1.45; color: #5c5c5c;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
footer { display: flex; align-items: center; justify-content: space-between; font-size: 26px; color: #6b6b6b; }
.meta { display: flex; align-items: center; gap: 14px; }
.dot { color: #b0b0b0; }
.level { color: var(--tone); background: color-mix(in oklab, var(--tone) 9%, #fff); padding: 4px 14px; border-radius: 8px; font-weight: 500; }
</style></head><body>
<div class="grid"></div>
<div class="icon">${icon}</div>
<div class="trace"></div>
<div class="frame">
  <header class="brand"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#1a1a1a"/><path d="${WAVE}" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(SITE.name)}</header>
  <main>
    <div class="kicker">${esc(kicker)}</div>
    <h1>${esc(title)}</h1>
    ${summary ? `<p class="summary">${esc(summary)}</p>` : ""}
  </main>
  <footer><div class="meta">${chips}</div><div>${esc(new URL(SITE.origin).host)}</div></footer>
</div>
</body></html>`
}

const old = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : { template: 0, cards: {} }
const pages = SITE_PAGES.filter((p) => p.card)
const stale = pages.filter(
  (p) => all || old.template !== OG_TEMPLATE || JSON.stringify(old.cards[p.path]) !== JSON.stringify(p.card) || !fs.existsSync(join(pub, ogImagePath(p))),
)

if (stale.length) {
  const browser = await chromium.launch({ channel: "chrome" })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
    for (const p of stale) {
      await page.setContent(cardHtml(p), { waitUntil: "load" })
      await page.evaluate(() => document.fonts.ready)
      // long titles step down until they fit two lines
      await page.evaluate(() => {
        const h1 = document.querySelector("h1")
        let size = 80
        while (size > 52 && h1.getBoundingClientRect().height > size * 1.12 * 2 + 2) h1.style.fontSize = `${(size -= 4)}px`
      })
      const out = join(pub, ogImagePath(p))
      fs.mkdirSync(dirname(out), { recursive: true })
      await page.screenshot({ path: out })
      console.log(ogImagePath(p))
    }
  } finally {
    await browser.close()
  }
}

// drop cards whose page is gone
const keep = new Set(pages.map((p) => ogImagePath(p)))
for (const path of Object.keys(old.cards)) {
  const file = `/og${path}.png`
  if (!keep.has(file) && fs.existsSync(join(pub, file))) {
    fs.rmSync(join(pub, file))
    console.log(`removed ${file}`)
  }
}
const manifest = { template: OG_TEMPLATE, cards: Object.fromEntries(pages.map((p) => [p.path, p.card])) }
fs.mkdirSync(dirname(manifestFile), { recursive: true })
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + "\n")
console.log(`${stale.length} drawn, ${pages.length} cards`)
