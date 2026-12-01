import * as React from "react"
import { BookA, Calculator, Shapes } from "lucide-react"
import { HomePage as CourseHome, useKitText } from "jim-learn/kit"
import { LESSONS } from "@/curriculum/curriculum"
import { useSiteText } from "@/i18n/react"

// The demo widget brings the lab toolkit and KaTeX with it; keep them out of the first download.
const OhmsLawLab = React.lazy(() => import("@/widgets/basics/OhmsLawLab").then((m) => ({ default: m.OhmsLawLab })))

/** jim-learn/kit's home page with Ohmwork's pitch, its demo (the Ohm's law bench) and its three reference pages. */
export function HomePage() {
  const t = useSiteText()
  const { nav } = useKitText()
  return (
    <CourseHome
      title={t.home.title}
      lead={t.home.lead(LESSONS.length)}
      demo={<OhmsLawLab compact />}
      shortcuts={[
        { to: "/tools", icon: Calculator, title: t.nav.tools, text: t.home.toolsText },
        { to: "/symbols", icon: Shapes, title: t.nav.symbols, text: t.home.symbolsText },
        { to: "/glossary", icon: BookA, title: nav.glossary, text: t.home.glossaryText },
      ]}
    />
  )
}
