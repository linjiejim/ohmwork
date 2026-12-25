import * as React from "react"
import { Route, Routes } from "react-router"
import { ChapterPage, GlossaryPage, LessonPage, NotFoundPage } from "jim-learn/kit"
import { FilmSheet } from "jim-learn/kit/films"
import { HomePage } from "@/site/HomePage"
import { Shell } from "@/site/Shell"
import { SITE } from "@/site/site.config"

// Reference pages load on demand: the tools page pulls in the widget toolkit and KaTeX.
const ToolsPage = React.lazy(() => import("@/site/ToolsPage").then((m) => ({ default: m.ToolsPage })))
const SymbolsPage = React.lazy(() => import("@/site/SymbolsPage").then((m) => ({ default: m.SymbolsPage })))
const BenchPage = React.lazy(() => import("@/site/BenchPage").then((m) => ({ default: m.BenchPage })))
const later = (el: React.ReactNode) => <React.Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>{el}</React.Suspense>

/** The site's pages. Mounted twice: at the root in Chinese, under /en in English (src/site/site.config.ts published). */
function pages() {
  return [
    <Route key="home" index element={<HomePage />} />,
    <Route key="chapter" path="learn/:chapterId" element={<ChapterPage />} />,
    <Route key="lesson" path="learn/:chapterId/:lessonSlug" element={<LessonPage />} />,
    <Route key="tools" path="tools/:toolId?" element={later(<ToolsPage />)} />,
    <Route key="circuits" path="circuits" element={later(<BenchPage />)} />,
    <Route key="symbols" path="symbols" element={later(<SymbolsPage />)} />,
    <Route key="glossary" path="glossary" element={<GlossaryPage />} />,
    <Route key="missing" path="*" element={<NotFoundPage />} />,
  ]
}

export function App() {
  return (
    <Routes>
      {/* development only: a contact sheet of a lesson film's frames (npx jim-learn-films frames) */}
      {import.meta.env.DEV && <Route path="dev/film/:chapter/:slug" element={<FilmSheet films={import.meta.glob("/src/films/*/*/Film.tsx")} />} />}
      <Route element={<Shell />}>
        {(SITE.published.en || import.meta.env.DEV) && <Route path="en">{pages()}</Route>}
        {pages()}
      </Route>
    </Routes>
  )
}
