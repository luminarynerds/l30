import { useEffect, useRef } from "react"
import FocusTrap from "focus-trap-react"
import { X } from "lucide-react"
import QuickAnswers from "./QuickAnswers"
import { t } from "@/i18n"

interface KnowledgeBaseDrawerProps {
  open: boolean
  onClose: () => void
}

export function KnowledgeBaseDrawer({ open, onClose }: KnowledgeBaseDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  if (!open) return null

  const drawerLabel = t("aria.knowledgeBaseDrawer.title", "Knowledge Base")

  return (
    <div className="fixed inset-0 z-[60]">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <FocusTrap
        focusTrapOptions={{
          escapeDeactivates: true,
          onDeactivate: onClose,
          allowOutsideClick: true,
          returnFocusOnDeactivate: true,
          initialFocus: () => closeRef.current ?? undefined,
          fallbackFocus: () => closeRef.current ?? document.body,
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={drawerLabel}
          className="absolute right-0 top-0 h-full w-full max-w-md bg-lsc-white dark:bg-earth-900 shadow-xl overflow-y-auto motion-reduce:transition-none"
        >
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700 sticky top-0 bg-inherit z-10">
            <h2 className="font-serif text-lg">{drawerLabel}</h2>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t("common.close", "Close")}
              className="inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className="p-4">
            <QuickAnswers />
          </div>
        </div>
      </FocusTrap>
    </div>
  )
}
