/**
 * The pictures in README.md / README.en.md, each in Chinese and English, light and dark:
 *
 *   docs/images/cover-<zh|en>-<light|dark>.png  the cover: name, headline and the Uno in 3D
 *   docs/images/home-<zh|en>-<light|dark>.png   the home page, sidebar with every chapter, for the outline
 *   docs/images/demo-<zh|en>-<light|dark>.gif   a lab in motion: harmonics added one by one into a square wave
 *
 *   node scripts/readme-media.mjs             # all twelve
 *   node scripts/readme-media.mjs demo-zh     # just the ones whose name contains this
 *
 * Captures the real pages from the dev server (npm run dev, port 5273; or set SHOTS_DEV_URL, e.g. to the
 * live site), through the installed Chrome (playwright-core), with reduced motion so the 3D camera settles
 * at once. The background is GitHub's own page colour in each theme, so the pictures sit flush on the
 * README; the README picks the light or dark file with <picture>. The GIF needs ffmpeg (brew install ffmpeg).
 */
import { chromium } from "playwright-core"
import { execFileSync } from "node:child_process"
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs"

const base = process.env.SHOTS_DEV_URL ?? "http://localhost:5273"
const only = process.argv[2]
const root = new URL("..", import.meta.url).pathname
const tmp = `${root}.cache/readme-media`
const out = (file) => `${root}docs/images/${file}`

/** GitHub's page colours, so the pictures have no visible edge on the README. */
const THEME = {
  light: { bg: "#ffffff", fg: "#1f2328", muted: "#59636e", border: "#d1d9e0", shadow: "0 16px 48px rgba(31,35,40,.14)" },
  dark: { bg: "#0d1117", fg: "#e6edf3", muted: "#9198a1", border: "#3d444d", shadow: "none" },
}

const LOCALE = {
  zh: {
    prefix: "",
    lang: "zh-CN",
    headline: "动手拨一拨，<br>电路就看懂了",
    sub: "58 节课，每个概念一个能拖的实验",
    board: "整块板子",
    fourier: "用正弦波拼出一个波形",
  },
  en: {
    prefix: "/en",
    lang: "en-US",
    headline: "Nudge it, and<br>the circuit makes sense",
    sub: "58 lessons, a lab to drag for every idea",
    board: "The whole board",
    fourier: "Build a waveform from sine waves",
  },
}

const LOGO = `<svg viewBox="0 0 24 24" width="36" height="36"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M3.5 12H7L8.5 7.5L11.5 16.5L14.5 7.5L16 12H20.5" fill="none" stroke="var(--bg)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`

/** How far to drag the 3D board before the shot, px right and down (README_DRAG="x,y" to try others). */
const [DRAG_X, DRAG_Y] = (process.env.README_DRAG ?? "-60,0").split(",").map(Number)
const lab = (page, title) => page.locator("[data-lab]", { hasText: title }).first()
const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))

async function open(browser, theme, l, path, opts = {}) {
  const page = await browser.newPage({
    viewport: opts.size ?? { width: 1100, height: 900 },
    deviceScaleFactor: opts.scale ?? 1.5,
    locale: l.lang,
    colorScheme: theme,
    reducedMotion: "reduce",
    isMobile: !!opts.mobile,
    hasTouch: !!opts.mobile,
  })
  await page.goto(`${base}${l.prefix}${path}`)
  await page.locator("[data-lab]").first().waitFor()
  return page
}

/** The Uno board map in 3D, from the title bar down to its row of blocks (the cover frames it). */
async function boardShot(browser, theme, l) {
  const page = await open(browser, theme, l, "/learn/boards/arduino-uno")
  const card = lab(page, l.board)
  await card.locator("header").getByRole("radio").nth(1).click()
  await card.locator("canvas").waitFor()
  await card.scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
  // the first frame can be fitted before the canvas has its final size: ask for the whole board again
  const blocks = await card.evaluate((el) => {
    const top = el.querySelector("canvas").getBoundingClientRect().top
    const below = [...el.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().top > top)
    below.forEach((b, i) => b.setAttribute("data-readme-block", String(i)))
    return below.length
  })
  if (blocks) await card.locator('[data-readme-block="0"]').click()
  await page.waitForTimeout(600)
  // headless frames the overview a touch tighter than a real window, near corners on the edge:
  // turn it a little towards the front, the way a reader would drag it
  const c = await card.locator("canvas").boundingBox()
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(c.x + c.width / 2 + (DRAG_X * i) / 8, c.y + c.height / 2 + (DRAG_Y * i) / 8)
  await page.mouse.up()
  await page.waitForTimeout(900)
  const clip = await card.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const bottom = Math.max(...[...el.querySelectorAll("[data-readme-block]")].map((b) => b.getBoundingClientRect().bottom))
    return { x: r.left + 1, y: r.top + 1, width: r.width - 2, height: bottom + 11 - r.top - 1 }
  })
  const png = await page.screenshot({ clip })
  await page.close()
  return png
}

function coverHtml(theme, l, board) {
  const t = THEME[theme]
  const img = (png) => `data:image/png;base64,${png.toString("base64")}`
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  :root { --bg: ${t.bg} }
  * { box-sizing: border-box }
  body { margin: 0; width: 1280px; height: 640px; background: ${t.bg}; color: ${t.fg}; overflow: hidden; position: relative;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif; -webkit-font-smoothing: antialiased }
  .text { position: absolute; left: 80px; top: 50%; transform: translateY(-50%); width: 500px }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 26px; font-weight: 600; letter-spacing: -0.01em }
  h1 { margin: 36px 0 0; font-size: ${l.prefix ? 42 : 54}px; line-height: 1.22; font-weight: 700; letter-spacing: -0.02em }
  p { margin: 22px 0 0; font-size: 21px; line-height: 1.5; color: ${t.muted} }
  .board { position: absolute; right: 64px; top: 50%; transform: translateY(-50%); width: 620px; border: 1px solid ${t.border}; border-radius: 14px; overflow: hidden; box-shadow: ${t.shadow}; background: ${t.bg} }
  .board img { display: block; width: 100% }
  </style></head><body>
  <div class="text">
    <div class="brand">${LOGO}Ohmwork</div>
    <h1>${l.headline}</h1>
    <p>${l.sub}</p>
  </div>
  <div class="board"><img src="${img(board)}"></div>
  </body></html>`
}

async function cover(browser, theme, l, name) {
  const board = await boardShot(browser, theme, l)
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1.5 })
  await page.setContent(coverHtml(theme, l, board))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out(`${name}.png`) })
  await page.close()
}

/** The home page as a reader first sees it, every stage and chapter in the sidebar, framed like a window. */
async function home(browser, theme, l, name) {
  // tall enough for the whole sidebar, which runs longer in English (stage names wrap)
  const H = 940
  const page = await open(browser, theme, l, "/", { size: { width: 1280, height: H } })
  await page.waitForTimeout(800)
  const shot = await page.screenshot()
  await page.close()
  const t = THEME[theme]
  const pad = 40
  const framed = await browser.newPage({ viewport: { width: 1280 + 2 * pad, height: H + 2 * pad }, deviceScaleFactor: 1.25 })
  await framed.setContent(`<!doctype html><html><body style="margin:0;padding:${pad}px;background:${t.bg}">
    <div style="border:1px solid ${t.border};border-radius:12px;overflow:hidden;line-height:0;box-shadow:${theme === "light" ? "0 8px 30px rgba(31,35,40,.12)" : "none"}">
      <img src="data:image/png;base64,${shot.toString("base64")}" style="display:block;width:100%">
    </div></body></html>`)
  await framed.screenshot({ path: out(`${name}.png`) })
  await framed.close()
}

/**
 * The Fourier lab, harmonics slider dragged from 1 up to 25 and back. Each value is captured once
 * (the way down reuses them); a drawn pointer sits on the thumb, since screenshots carry no cursor.
 */
async function demo(browser, theme, l, name) {
  const page = await open(browser, theme, l, "/learn/ac-signals/spectrum")
  const t = THEME[theme]
  await lab(page, l.fourier).evaluate((card, bg) => {
    // lift the card onto a plain stage at a README-friendly width, without the readouts under the controls
    const stage = document.createElement("div")
    stage.id = "readme-stage"
    stage.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${bg};padding:24px`
    card.style.width = "600px"
    card.style.margin = "0"
    card.querySelector("dl")?.style.setProperty("display", "none")
    card.querySelector("div.grid")?.children[2]?.style.setProperty("display", "none")
    card.querySelector("div.divide-y")?.lastElementChild?.setAttribute("data-readme-caption", "")
    stage.appendChild(card)
    const pointer = document.createElement("div")
    pointer.id = "readme-pointer"
    pointer.style.cssText = "position:fixed;z-index:2147483647;width:22px;height:30px;pointer-events:none"
    pointer.innerHTML = `<svg viewBox="0 0 22 30" width="22" height="30"><path d="M2 2 L2 24 L7.5 18.5 L11.5 27.5 L15 26 L11 17.2 L18.5 17.2 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`
    stage.appendChild(pointer)
    // inside React's root, or the slider's input events never reach React
    ;(document.getElementById("root") ?? document.body.firstElementChild).appendChild(stage)
  }, t.bg)
  const card = page.locator("#readme-stage [data-lab]")
  const range = card.locator("input[type=range]").first()

  const dir = `${tmp}/${name}`
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  await page.waitForTimeout(600)

  const TOP = 25
  const set = (v) =>
    range.evaluate((el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v))
      el.dispatchEvent(new Event("input", { bubbles: true }))
    }, v)
  // the caption under the controls changes length with the slider: hold its tallest, so the card keeps its size
  let tallest = 0
  for (let v = 1; v <= TOP; v++) {
    await set(v)
    tallest = Math.max(tallest, await card.locator("[data-readme-caption]").evaluate((el) => el.getBoundingClientRect().height))
  }
  await card.locator("[data-readme-caption]").evaluate((el, h) => el.style.setProperty("min-height", `${h}px`), tallest)
  await set(1)
  await frame(page)
  const clip = await card.boundingBox()

  const shots = new Map()
  async function shoot(v) {
    await set(v)
    await range.evaluate((el, v) => {
      const r = el.getBoundingClientRect()
      const f = (v - Number(el.min)) / (Number(el.max) - Number(el.min))
      const x = r.left + 8 + f * (r.width - 16)
      const p = document.getElementById("readme-pointer")
      p.style.left = `${x - 3}px`
      p.style.top = `${r.top + r.height / 2 - 2}px`
    }, v)
    await frame(page)
    const file = `${dir}/${String(v).padStart(3, "0")}.png`
    await page.screenshot({ path: file, clip })
    shots.set(v, file)
  }

  for (let v = 1; v <= TOP; v++) await shoot(v)
  await page.close()

  // [value, seconds on screen]
  const seq = [[1, 1.0]]
  for (let v = 2; v < TOP; v++) seq.push([v, 0.11])
  seq.push([TOP, 1.6])
  for (let v = TOP - 2; v >= 1; v -= 2) seq.push([v, 0.06])
  const list = seq.map(([v, s]) => `file '${shots.get(v)}'\nduration ${s}`).join("\n") + `\nfile '${shots.get(1)}'\n`
  writeFileSync(`${dir}/list.txt`, list)
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`,
    "-vf", "split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
    "-fps_mode", "vfr", "-loop", "0", out(`${name}.gif`),
  ])
}

const browser = await chromium.launch({ channel: "chrome" })
try {
  for (const [kind, make, ext] of [["cover", cover, "png"], ["home", home, "png"], ["demo", demo, "gif"]])
    for (const lang of ["zh", "en"])
      for (const theme of ["light", "dark"]) {
        const name = `${kind}-${lang}-${theme}`
        if (only && !name.includes(only)) continue
        await make(browser, theme, LOCALE[lang], name)
        console.log(`docs/images/${name}.${ext}  ${Math.round(statSync(out(`${name}.${ext}`)).size / 1024)} KB`)
      }
} finally {
  await browser.close()
}
