/**
 * Quizzes across the course: the correct answer must not sit in the same position most of the time
 * (guessing one letter shouldn't pay), every wrong option carries a hint, and each translation keeps
 * the same order and answer as the Chinese text.
 */
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// Read the sources as text: the MDX plugin would compile an import of them.
const CONTENT = path.resolve(__dirname, "../content")
const files: Record<string, string> = Object.fromEntries(
  fs.readdirSync(CONTENT).flatMap((chapter) =>
    fs
      .readdirSync(path.join(CONTENT, chapter))
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => [`${chapter}/${f}`, fs.readFileSync(path.join(CONTENT, chapter, f), "utf8")]),
  ),
)

type Q = { file: string; options: string[]; answer: number; hints: string[] | null }
const QUIZ = /<(?:Quiz|Predict)\b([\s\S]*?)\/>/g

function quizzes(file: string, text: string): Q[] {
  return [...text.matchAll(QUIZ)].map(([, body]) => {
    const options = JSON.parse(body.match(/options=\{(\[[\s\S]*?\])\}/)?.[1] ?? "[]") as string[]
    const answer = Number(body.match(/answer=\{(\d+)\}/)?.[1] ?? -1)
    const h = body.match(/hints=\{(\[[\s\S]*?\])\}/)?.[1]
    return { file, options, answer, hints: h ? (JSON.parse(h) as string[]) : null }
  })
}

const all = Object.entries(files).flatMap(([file, text]) => quizzes(file, text))
const zh = all.filter((q) => !q.file.endsWith(".en.mdx"))

describe("quizzes", () => {
  it("are found", () => {
    expect(zh.length).toBeGreaterThan(100)
  })

  it("spread the correct answer across positions", () => {
    const counts = [0, 0, 0]
    for (const q of zh) counts[q.answer]++
    for (const c of counts) expect(c / zh.length, `answers per position A/B/C: ${counts.join("/")}`).toBeLessThan(0.45)
  })

  it("give a hint for every wrong option, and none for the right one", () => {
    const problems = all.flatMap((q, i) => {
      const where = `${q.file} quiz ${i}: ${q.options[q.answer]}`
      if (!q.hints) return [`${where}: no hints`]
      if (q.hints.length !== q.options.length) return [`${where}: ${q.hints.length} hints for ${q.options.length} options`]
      return q.hints.flatMap((h, k) => (k === q.answer ? (h ? [`${where}: hint on the right answer`] : []) : h.trim() ? [] : [`${where}: option ${k} has no hint`]))
    })
    expect(problems).toEqual([])
  })

  it("keep the same order and answer in translations", () => {
    const problems: string[] = []
    for (const [file, text] of Object.entries(files)) {
      if (!file.endsWith(".en.mdx")) continue
      const en = quizzes(file, text)
      const base = quizzes(file.replace(/\.en\.mdx$/, ".mdx"), files[file.replace(/\.en\.mdx$/, ".mdx")] ?? "")
      if (en.length !== base.length) problems.push(`${file}: ${en.length} quizzes, Chinese has ${base.length}`)
      en.forEach((q, i) => {
        if (base[i] && (q.answer !== base[i].answer || q.options.length !== base[i].options.length)) problems.push(`${file} quiz ${i}: answer ${q.answer}, Chinese ${base[i].answer}`)
      })
    }
    expect(problems).toEqual([])
  })
})
