import * as React from "react"
import { Route, Routes, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Page } from "@/components/ui/page"
import { StateView } from "@/components/ui/state"
import { ChapterPage } from "@/site/ChapterPage"
import { HomePage } from "@/site/HomePage"
import { LessonPage } from "@/site/LessonPage"
import { Shell } from "@/site/Shell"
import { useLocalePath, useSiteText } from "@/i18n/react"

// Reference pages load on demand: the tools page pulls in the widget toolkit and KaTeX.
const ToolsPage = React.lazy(() => import("@/site/ToolsPage").then((m) => ({ default: m.ToolsPage })))
const SymbolsPage = React.lazy(() => import("@/site/SymbolsPage").then((m) => ({ default: m.SymbolsPage })))
const GlossaryPage = React.lazy(() => import("@/site/GlossaryPage").then((m) => ({ default: m.GlossaryPage })))
// development only: a contact sheet of a lesson film's frames (scripts/films/frames.mjs)
const FilmSheet = import.meta.env.DEV ? React.lazy(() => import("@/films/FilmSheet")) : () => null
const later = (el: React.ReactNode) => <React.Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>{el}</React.Suspense>

function NotFound() {
  const navigate = useNavigate()
  const t = useSiteText()
  const to = useLocalePath()
  return (
    <Page width="narrow">
      <StateView kind="empty" title={t.notFound.title} action={<Button onClick={() => navigate(to("/"))}>{t.notFound.backHome}</Button>} />
    </Page>
  )
}

/** The site's pages. Mounted twice: at the root in Chinese, under /en in English (src/i18n/locale.ts). */
function pages() {
  return [
    <Route key="home" index element={<HomePage />} />,
    <Route key="chapter" path="learn/:chapterId" element={<ChapterPage />} />,
    <Route key="lesson" path="learn/:chapterId/:lessonSlug" element={<LessonPage />} />,
    <Route key="tools" path="tools/:toolId?" element={later(<ToolsPage />)} />,
    <Route key="symbols" path="symbols" element={later(<SymbolsPage />)} />,
    <Route key="glossary" path="glossary" element={later(<GlossaryPage />)} />,
    <Route key="missing" path="*" element={<NotFound />} />,
  ]
}

export function App() {
  return (
    <Routes>
      {import.meta.env.DEV && <Route path="dev/film/:chapter/:slug" element={later(<FilmSheet />)} />}
      <Route element={<Shell />}>
        <Route path="en">{pages()}</Route>
        {pages()}
      </Route>
    </Routes>
  )
}
