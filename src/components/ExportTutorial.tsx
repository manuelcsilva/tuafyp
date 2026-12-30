import type { RefObject } from "react"
import type { Messages } from "@/i18n/translations"

const images = [
  ["/tutorial/step-01-menu.jpg", "Profile menu highlighted in pink."],
  ["/tutorial/step-02-settings.jpg", "Settings and privacy highlighted in pink."],
  ["/tutorial/step-03-account.jpg", "Account option highlighted in pink."],
  ["/tutorial/step-04-download-data.jpg", "Download your data option highlighted in pink."],
  ["/tutorial/step-05-json-format.jpg", "JSON format selected."],
  ["/tutorial/step-06-select-data.jpg", "TikTok data sections to select."],
  ["/tutorial/step-07-request-data.jpg", "Request data button highlighted."],
  ["/tutorial/step-08-download-ready.jpg", "Download button for the ready export."],
]

interface ExportTutorialProps {
  copy: Messages
  open: boolean
  sectionRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
  onHaveFile: () => void
}

export function ExportTutorial({ copy, open, sectionRef, onOpenChange, onHaveFile }: ExportTutorialProps) {
  return (
    <section ref={sectionRef} className="w-full max-w-xl scroll-mt-6 text-left" aria-labelledby="export-tutorial-title">
      <details open={open} onToggle={(event) => onOpenChange(event.currentTarget.open)} className="group rounded-2xl border border-white/10 bg-zinc-900/50">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 sm:px-5 [&::-webkit-details-marker]:hidden">
          <span><span id="export-tutorial-title" className="block text-sm font-semibold text-zinc-100">{copy.tutorialTitle}</span><span className="mt-1 block text-xs text-zinc-500">{copy.tutorialHint}</span></span>
          <span aria-hidden="true" className="text-xl text-lime-200 transition-transform group-open:rotate-45">+</span>
        </summary>
        <ol className="grid grid-cols-1 gap-3 px-3 pb-3 sm:grid-cols-2 sm:px-4 sm:pb-4">
          {copy.tutorialSteps.map(([title, description], index) => {
            const [image, alt] = images[index]
            return <li key={image} className="overflow-hidden rounded-xl border border-white/8 bg-black/20"><figure>
              <img src={image} alt={alt} width="900" height="675" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-contain bg-black" />
              <figcaption className="p-4"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-lime-200">{copy.step} {String(index + 1).padStart(2, "0")}</p><h3 className="mt-1 text-sm font-semibold text-zinc-100">{title}</h3><p className="mt-1 text-xs leading-5 text-zinc-400">{description}</p></figcaption>
            </figure></li>
          })}
        </ol>
        <p className="mx-3 mb-3 rounded-xl border border-lime-200/10 bg-lime-200/5 px-4 py-3 text-xs leading-5 text-zinc-400 sm:mx-4 sm:mb-4">{copy.tutorialNote}</p>
        <div className="px-3 pb-4 sm:px-4"><button type="button" onClick={onHaveFile} className="min-h-12 w-full rounded-xl bg-lime-300 px-5 font-semibold text-zinc-950 transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200">{copy.haveFile}</button></div>
      </details>
    </section>
  )
}
