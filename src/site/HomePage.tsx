import * as React from "react"
import { HomePage as CourseHome } from "jim-learn/kit"
import { useSiteText } from "@/i18n/react"

const Opening = React.lazy(() => import("./Opening"))

/** The series' home page with Ohmwork's words and its opening: what the little resistor beside an LED is for. */
export function HomePage() {
  const { home, nav } = useSiteText()
  return (
    <CourseHome
      title={home.title.map((part) => (
        <span key={part} className="inline-block whitespace-pre">
          {part}
        </span>
      ))}
      lead={home.lead}
      demo={<Opening />}
      demoHeight={500}
      point={home.point}
      links={[
        { to: "/tools", label: nav.tools },
        { to: "/symbols", label: nav.symbols },
      ]}
    />
  )
}
