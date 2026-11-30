import * as React from "react"
import { Segmented } from "@/components/ui/segmented"
import { Spinner } from "@/components/ui/spinner"
import { useSiteText } from "@/i18n/react"

/*
 * Optional 3D views. A lab that has one shows a 平面 / 立体 switch in its title bar; the flat picture
 * stays the default and the lesson loads exactly as before. The 3D code (three.js and the scene) is a
 * separate chunk, fetched the first time someone points at the switch or picks 立体. Where WebGL 2 is
 * missing the switch isn't shown; where drawing fails anyway the flat picture comes back with a note.
 * This file must not import three.js: everything here ships with the lessons.
 */

export type LabView = "flat" | "solid"

/** Whether this browser can draw the 3D views (three.js needs WebGL 2). Checked without creating a context. */
export function canDrawSolid() {
  return typeof window !== "undefined" && typeof window.WebGL2RenderingContext === "function"
}

export type LazySolid<P extends object> = React.LazyExoticComponent<React.ComponentType<P>> & {
  /** Start fetching the code now (on hover, say), so picking 立体 shows it at once. */
  preload: () => void
}

/**
 * A 3D view loaded on demand: pass `() => import("./SomethingSolid")`, a module whose default export is the
 * scene. Call it once at module level. A failed fetch is forgotten, so the next attempt tries again.
 */
export function lazySolid<P extends object>(load: () => Promise<{ default: React.ComponentType<P> }>): LazySolid<P> {
  let pending: Promise<{ default: React.ComponentType<P> }> | undefined
  const get = () =>
    (pending ??= load().catch((error: unknown) => {
      pending = undefined
      throw error
    }))
  return Object.assign(
    React.lazy(get),
    {
      preload: () => {
        get().catch(() => {})
      },
    },
  )
}

/** 平面 / 立体, for a lab's title bar (`<Lab actions>`). Renders nothing where 3D can't be drawn. */
export function ViewToggle({ value, onChange, preload }: { value: LabView; onChange: (view: LabView) => void; preload?: () => void }) {
  const { kit } = useSiteText()
  const [can] = React.useState(canDrawSolid)
  if (!can) return null
  return (
    <span className="contents" onPointerEnter={preload} onFocus={preload}>
      <Segmented
        size="sm"
        aria-label={kit.view}
        value={value}
        onValueChange={onChange}
        options={[
          { value: "flat", label: kit.flat },
          { value: "solid", label: kit.solid },
        ]}
      />
    </span>
  )
}

/**
 * Where a lab shows its 3D view: `children` is the lazily loaded scene, `flat` the picture it stands in for.
 * The flat picture holds the place while the code loads, and comes back with a short note if it can't be drawn.
 */
export function Solid({ flat, children }: { flat: React.ReactNode; children: React.ReactNode }) {
  const { kit } = useSiteText()
  return (
    <SolidBoundary flat={flat} note={kit.solidFailed}>
      <React.Suspense
        fallback={
          <div aria-busy className="relative">
            {flat}
            <Spinner label={kit.solidLoading} className="absolute top-0 right-0 text-faint-foreground" />
          </div>
        }
      >
        {children}
      </React.Suspense>
    </SolidBoundary>
  )
}

class SolidBoundary extends React.Component<{ flat: React.ReactNode; note: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div>
        {this.props.flat}
        <p role="status" className="mt-2 max-w-[280px] text-center text-caption text-muted-foreground">
          {this.props.note}
        </p>
      </div>
    )
  }
}
