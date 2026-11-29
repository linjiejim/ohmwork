import { Share } from "lucide-react"
import { Button } from "@/components/ui/button"
import { notify } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { SITE } from "@/site/seo"
import { useSiteText } from "@/i18n/react"

/**
 * Share a page. On a phone (coarse pointer with the Web Share API) the system share sheet opens;
 * elsewhere the link is copied and a toast says so. Always the canonical address, never localhost
 * or a preview host. A quiet ghost button: it sits at the end of a page, never in the reader's way.
 */
export function ShareButton({ path, title, text, className }: { path: string; title: string; text?: string; className?: string }) {
  const url = SITE.origin + path
  const { lesson } = useSiteText()
  const share = async () => {
    const phone = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches
    if (phone) {
      try {
        await navigator.share({ title, text, url })
        return
      } catch (e) {
        // the reader closed the sheet: nothing to report
        if (e instanceof DOMException && e.name === "AbortError") return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      notify.success(lesson.copied)
    } catch {
      notify.error(lesson.copyFailed(url))
    }
  }
  return (
    <Button variant="ghost" size="sm" onClick={() => void share()} className={cn("text-muted-foreground", className)}>
      <Share />
      {lesson.share}
    </Button>
  )
}
