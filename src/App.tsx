import { useEffect, useRef, useState } from "react"
import { ArrowDown, Heart, LockKeyhole, Sparkles } from "lucide-react"
import { ExportTutorial } from "@/components/ExportTutorial"
import { UploadForm } from "@/components/UploadForm"
import { WrappedStory } from "@/components/WrappedStory"
import { messages, type Locale } from "@/i18n/translations"
import { SHARE_URL } from "@/config/site"
import type { WrappedStats } from "@/types/tiktok"

function App() {
  const [stats, setStats] = useState<WrappedStats | null>(null)
  const [locale, setLocale] = useState<Locale>("pt-PT")
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const tutorialRef = useRef<HTMLElement>(null)
  const uploadRef = useRef<HTMLElement>(null)
  const copy = messages[locale]

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === "pt-PT" ? "TikTok Wrapped grátis | TuaFYP" : "TikTok Wrapped online | TuaFYP"
    const metaContent: Record<string, string> = {
      'meta[name="description"]': copy.heroDescription,
      'meta[property="og:title"]': document.title,
      'meta[property="og:description"]': copy.heroDescription,
      'meta[property="og:site_name"]': "TuaFYP",
      'meta[property="og:locale"]': locale === "pt-PT" ? "pt_PT" : "en_US",
      'meta[name="twitter:title"]': document.title,
      'meta[name="twitter:description"]': copy.heroDescription,
    }
    for (const [selector, content] of Object.entries(metaContent)) {
      const meta = document.querySelector<HTMLMetaElement>(selector)
      if (meta) meta.content = content
    }
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement("link")
      canonical.rel = "canonical"
      document.head.append(canonical)
    }
    canonical.href = `${SHARE_URL.replace(/\/$/, "")}/`
    let schema = document.querySelector<HTMLScriptElement>("#website-schema")
    if (!schema) {
      schema = document.createElement("script")
      schema.id = "website-schema"
      schema.type = "application/ld+json"
      document.head.append(schema)
    }
    schema.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "TuaFYP", alternateName: "Tua FYP", url: canonical.href })
  }, [copy.heroDescription, locale])

  function start() {
    setTutorialOpen(true)
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    window.setTimeout(() => tutorialRef.current?.scrollIntoView({ behavior, block: "start" }), 30)
  }

  function haveFile() {
    setShowUpload(true)
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    window.setTimeout(() => uploadRef.current?.scrollIntoView({ behavior, block: "center" }), 30)
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#101114] text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 overflow-hidden"><div className="absolute -left-40 top-28 size-96 rounded-full bg-lime-300/8 blur-3xl" /><div className="absolute -right-36 top-96 size-96 rounded-full bg-cyan-300/8 blur-3xl" /></div>
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <a href="#inicio" className="inline-flex items-center gap-2 rounded-lg text-sm font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300"><span className="grid size-8 place-items-center rounded-xl bg-lime-300 text-zinc-950"><Sparkles aria-hidden="true" size={17} /></span>{copy.brand}</a>
          <div className="flex items-center gap-3"><span className="hidden items-center gap-2 text-xs text-zinc-500 sm:flex"><LockKeyhole aria-hidden="true" size={14} />{copy.privacy}</span><label className="sr-only" htmlFor="language">Language</label><select id="language" value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className="min-h-10 rounded-lg border border-white/10 bg-zinc-900 px-2 text-xs text-zinc-200 focus-visible:outline-2 focus-visible:outline-lime-300"><option value="pt-PT">PT</option><option value="en">EN</option></select></div>
        </header>

        {stats ? <WrappedStory stats={stats} copy={copy} locale={locale} onStartOver={() => setStats(null)} /> : <>
          <section id="inicio" className="flex flex-col items-center pb-14 pt-8 text-center sm:pb-20">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300"><span className="size-1.5 rounded-full bg-lime-300" />{copy.eyebrow}</p>
            <h1 className="text-balance text-5xl font-semibold leading-[0.95] tracking-[-0.07em] sm:text-7xl md:text-8xl">{copy.heroTitle}<br /><span className="text-lime-300">{copy.heroAccent}</span></h1>
            <p className="mx-auto mt-6 max-w-lg text-pretty text-base leading-7 text-zinc-400 sm:text-lg">{copy.heroDescription}</p>
            <button type="button" onClick={start} className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-lime-300 px-6 font-semibold text-zinc-950 transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-200"><Sparkles aria-hidden="true" size={17} />{copy.start}</button>
            <div className="mt-10 grid w-full max-w-xl grid-cols-1 gap-3 text-left sm:grid-cols-3"><Feature icon={LockKeyhole} title={copy.featureLocal} detail={copy.featureLocalDetail} /><Feature icon={Heart} title={copy.featureYear} detail={copy.featureYearDetail} /><Feature icon={ArrowDown} title={copy.featureSave} detail={copy.featureSaveDetail} /></div>
          </section>
          <section aria-labelledby="seo-about-title" className="mx-auto mb-12 grid w-full max-w-xl gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-white/8 bg-white/[0.025] p-4 sm:col-span-2"><h2 id="seo-about-title" className="text-base font-semibold text-zinc-100">{copy.seoIntroTitle}</h2><p className="mt-2 text-sm leading-6 text-zinc-400">{copy.seoIntroBody}</p></article>
            <article className="rounded-2xl border border-white/8 bg-white/[0.025] p-4"><h3 className="text-sm font-semibold text-zinc-100">{copy.seoPrivacyTitle}</h3><p className="mt-2 text-xs leading-5 text-zinc-400">{copy.seoPrivacyBody}</p></article>
            <article className="rounded-2xl border border-white/8 bg-white/[0.025] p-4"><h3 className="text-sm font-semibold text-zinc-100">{copy.seoEstimateTitle}</h3><p className="mt-2 text-xs leading-5 text-zinc-400">{copy.seoEstimateBody}</p></article>
          </section>
          <div className="mx-auto flex w-full flex-col items-center gap-5 pb-12">
            <ExportTutorial copy={copy} open={tutorialOpen} sectionRef={tutorialRef} onOpenChange={setTutorialOpen} onHaveFile={haveFile} />
            {showUpload && <section ref={uploadRef} className="flex w-full justify-center scroll-mt-8"><UploadForm onComplete={setStats} copy={copy} /></section>}
          </div>
          <aside data-ad-slot="primary" aria-label={copy.ad} className="mx-auto mb-6 flex min-h-20 w-full max-w-xl flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-4 text-center"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-600">{copy.ad}</p><p className="mt-1 text-xs text-zinc-600">{copy.adHint}</p></aside>
        </>}
        {!stats && <footer className="mt-auto flex flex-col items-center justify-between gap-3 border-t border-white/8 py-5 text-center text-xs text-zinc-600 sm:flex-row sm:text-left"><p><span>{locale === "pt-PT" ? "Feito por " : "Made by "}</span><a href="https://github.com/manuelcsilva" target="_blank" rel="noreferrer" className="font-medium text-zinc-300 underline decoration-white/20 underline-offset-4 transition hover:text-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300">manuelcsilva</a></p><details className="max-w-xl text-left"><summary className="cursor-pointer text-center underline decoration-white/20 underline-offset-4 hover:text-zinc-300 sm:text-left">{copy.privacyDetailsTitle}</summary><p className="mt-2 leading-5 text-zinc-500">{copy.privacyDetailsBody}</p></details></footer>}
      </div>
    </main>
  )
}

interface FeatureProps { icon: typeof LockKeyhole; title: string; detail: string }
function Feature({ icon: Icon, title, detail }: FeatureProps) { return <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-3 sm:p-4"><Icon aria-hidden="true" size={16} className="mb-3 text-lime-200" /><p className="text-xs font-semibold text-zinc-200 sm:text-sm">{title}</p><p className="mt-1 text-[10px] leading-4 text-zinc-500 sm:text-xs">{detail}</p></div> }

export default App
