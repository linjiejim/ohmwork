/**
 * On a phone, can you drag a slider and watch the picture react on one screen?
 *
 * For every interactive widget in every lesson: scroll its picture (LabStage) to just under the top bar
 * of a 375 × 667 screen, then check that every control is on screen too. Reports how many widgets pass,
 * how many dock their controls (LabControls, src/lab/Lab.tsx), and lists the ones that don't pass.
 *
 * Needs the dev server (npm run dev; or set AUDIT_DEV_URL) and the installed Google Chrome.
 *
 *   node scripts/audit-mobile-labs.mjs
 */
import { chromium } from "playwright-core"

const base = process.env.AUDIT_DEV_URL ?? "http://localhost:5273"
const W = 375
const H = 667
const TOP_BAR = 56

const browser = await chromium.launch({ channel: "chrome" })
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: "reduce" })
  await page.goto(`${base}/`)
  const keys = await page.evaluate(async () => (await import("/src/curriculum/curriculum.ts")).LESSONS.map((l) => l.key))
  let total = 0
  let pass = 0
  let docked = 0
  const split = []
  for (const key of keys) {
    await page.goto(`${base}/learn/${key}`)
    await page.waitForSelector("article.lesson").catch(() => {})
    await page.waitForTimeout(400)
    const count = await page.evaluate(() => document.querySelectorAll("[data-lab]").length)
    for (let i = 0; i < count; i++) {
      const r = await page.evaluate(
        async ([i, H, top]) => {
          const lab = document.querySelectorAll("[data-lab]")[i]
          const stage = lab.querySelector(".overflow-x-auto")
          const controls = [...lab.querySelectorAll("input[type=range], [role=switch], [role=radiogroup] button, button[role=radio]")]
          if (!stage || !controls.length) return null
          // the page scrolls the document (jim-learn/kit's shell); an app-like page scrolls its main area
          const scroller = lab.closest(".overflow-y-auto") ?? document.scrollingElement
          scroller.scrollBy(0, stage.getBoundingClientRect().top - top)
          await new Promise((resolve) => setTimeout(resolve, 120))
          return {
            title: lab.querySelector("figcaption")?.textContent,
            onScreen: Math.max(...controls.map((c) => c.getBoundingClientRect().bottom)) <= H + 1,
            docked: !!lab.querySelector("[data-dock]"),
          }
        },
        [i, H, TOP_BAR],
      )
      if (!r) continue
      total++
      if (r.onScreen) pass++
      else split.push(`${key} · ${r.title}`)
      if (r.docked) docked++
    }
  }
  console.log(`${total} widgets with controls: picture and every control on one ${W} × ${H} screen in ${pass}, controls docked in ${docked}`)
  if (split.length) console.log(`not on one screen:\n  ${split.join("\n  ")}`)
} finally {
  await browser.close()
}
