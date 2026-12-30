import { useEffect, useRef, useState, type PointerEvent } from "react"
import { toBlob } from "html-to-image"
import { ArrowLeft, ArrowRight, Clock3, Download, Heart, MessageCircle, Music2, Pause, Play, RotateCcw, Share2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Messages, Locale } from "@/i18n/translations"
import type { WrappedStats } from "@/types/tiktok"
import { startAmbientMusic } from "@/lib/ambientMusic"
import { SHARE_URL } from "@/config/site"

interface WrappedStoryProps { stats: WrappedStats; copy: Messages; locale: Locale; onStartOver: () => void }
interface StoryCard { kind: "metric" | "summary"; label: string; value: string; detail: string; icon: typeof Sparkles; accent: string; isLong?: boolean }
const DURATION = 4800

function formatCount(value: number, locale: Locale) { return new Intl.NumberFormat(locale).format(value) }
function formatEstimatedTime(seconds: number | null, copy: Messages) {
  if (seconds === null) return copy.noData
  if (seconds > 0 && seconds < 60) return copy.lessMinute
  const minutes = Math.round(seconds / 60), hours = Math.floor(minutes / 60), remaining = minutes % 60
  if (hours === 0) return `${minutes} min`
  if (remaining === 0) return `${hours} h`
  return `${hours} h ${remaining} min`
}
function downloadBlob(blob: Blob, fileName: string) { const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.download = fileName; link.href = url; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000) }

export function WrappedStory({ stats, copy, locale, onStartOver }: WrappedStoryProps) {
  const [activeCard, setActiveCard] = useState(0), [statusMessage, setStatusMessage] = useState(""), [isSaving, setIsSaving] = useState(false), [isPreparingShare, setIsPreparingShare] = useState(false), [summaryFile, setSummaryFile] = useState<File | null>(null)
  const [elapsed, setElapsed] = useState(0), [paused, setPaused] = useState(false), [reducedMotion, setReducedMotion] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null), holdTimer = useRef<number | null>(null), held = useRef(false), pointerStart = useRef<number | null>(null), musicStop = useRef<(() => void) | null>(null)
  const topConversation = stats.topConversation
  const busiestDay = stats.busiestDay ? new Date(`${stats.busiestDay.date}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" }) : copy.noData
  const busiestMonth = stats.busiestMonth ? new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(stats.year, stats.busiestMonth - 1, 1)) : copy.noData
  const hour = stats.busiestHour === null ? copy.noData : `${String(stats.busiestHour).padStart(2, "0")}:00`
  const average = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(stats.averageVideosPerActiveDay)
  const cards: StoryCard[] = [
    { kind: "metric", label: `${copy.introLabel} ${stats.year}`, value: copy.introValue, detail: copy.introDetail, icon: Sparkles, accent: "from-lime-300/25 via-transparent to-cyan-300/15" },
    { kind: "metric", label: copy.suspense, value: "3… 2… 1…", detail: copy.suspenseDetail, icon: Sparkles, accent: "from-fuchsia-300/20 via-transparent to-violet-300/15" },
    { kind: "metric", label: copy.videos, value: formatCount(stats.watchedVideos, locale), detail: `${copy.videos} · ${stats.year}.`, icon: Play, accent: "from-cyan-300/25 via-transparent to-blue-400/15" },
    { kind: "metric", label: copy.busiestDay, value: busiestDay, detail: stats.busiestDay ? `${formatCount(stats.busiestDay.count, locale)} ${copy.videosCount}. ${copy.busiestDayDetail}` : copy.noData, icon: Sparkles, accent: "from-yellow-300/20 via-transparent to-orange-300/15", isLong: true },
    { kind: "metric", label: copy.busiestMonth, value: busiestMonth, detail: `${formatCount(stats.busiestMonthVideos, locale)} ${copy.videosCount} · ${copy.busiestMonthDetail}`, icon: Clock3, accent: "from-orange-300/20 via-transparent to-rose-300/15" },
    { kind: "metric", label: copy.time, value: formatEstimatedTime(stats.estimatedSeconds, copy), detail: stats.estimatedSeconds === null ? copy.estimateInsufficient : copy.estimateDetail, icon: Clock3, accent: "from-violet-300/25 via-transparent to-fuchsia-300/15", isLong: true },
    { kind: "metric", label: copy.lateNight, value: formatCount(stats.lateNightVideos, locale), detail: copy.lateNightDetail, icon: Clock3, accent: "from-indigo-300/20 via-transparent to-blue-300/15" },
    { kind: "metric", label: copy.activeDays, value: stats.activeDays ? formatCount(stats.activeDays, locale) : copy.noData, detail: `${average} ${copy.perDay}.`, icon: Play, accent: "from-teal-300/20 via-transparent to-cyan-300/15" },
    { kind: "metric", label: copy.longestStreak, value: stats.activeDays ? `${formatCount(stats.longestStreak, locale)} ${copy.dayUnit}` : copy.noData, detail: copy.streakDetail, icon: Sparkles, accent: "from-lime-300/20 via-transparent to-emerald-300/15", isLong: true },
    { kind: "metric", label: copy.busiestHour, value: hour, detail: stats.busiestHour === null ? copy.noData : `${formatCount(stats.busiestHourVideos, locale)} ${copy.videosCount} · ${copy.busiestHour.toString().padStart(2, "0")}:00–${String((stats.busiestHour + 1) % 24).padStart(2, "0")}:00`, icon: Clock3, accent: "from-amber-300/20 via-transparent to-yellow-300/15" },
    { kind: "metric", label: copy.likes, value: formatCount(stats.likedVideos, locale), detail: `${copy.likes} · ${stats.year}.`, icon: Heart, accent: "from-rose-300/25 via-transparent to-orange-300/15" },
    { kind: "metric", label: copy.suspense, value: topConversation ? copy.reveal : copy.noChats, detail: topConversation ? copy.suspenseDetail : copy.noYearMessages, icon: MessageCircle, accent: "from-fuchsia-300/20 via-transparent to-rose-300/15", isLong: true },
    { kind: "metric", label: copy.topChat, value: topConversation ? `@${topConversation.username}` : copy.noChats, detail: topConversation ? `${formatCount(topConversation.messages, locale)} ${copy.messageCount} · ${formatCount(stats.totalMessages, locale)} ${copy.total}` : copy.noYearMessages, icon: MessageCircle, accent: "from-orange-300/25 via-transparent to-lime-300/15", isLong: true },
    { kind: "summary", label: copy.summaryLabel, value: copy.summary, detail: copy.summaryDetail, icon: Share2, accent: "from-lime-300/20 via-transparent to-cyan-300/15", isLong: true },
  ]
  const summaryIndex = cards.length - 1, card = cards[activeCard], CardIcon = card.icon, isSummary = card.kind === "summary"

  useEffect(() => { const query = window.matchMedia("(prefers-reduced-motion: reduce)"); const update = () => { setReducedMotion(query.matches); setPaused(query.matches) }; update(); query.addEventListener("change", update); return () => query.removeEventListener("change", update) }, [])
  useEffect(() => { if (paused || activeCard === summaryIndex) return; const interval = window.setInterval(() => setElapsed((time) => time + 100), 100); return () => window.clearInterval(interval) }, [activeCard, paused, summaryIndex])
  useEffect(() => { if (elapsed < DURATION || activeCard >= summaryIndex) return; setActiveCard((index) => Math.min(summaryIndex, index + 1)); setElapsed(0) }, [activeCard, elapsed, summaryIndex])
  useEffect(() => { setElapsed(0) }, [activeCard])
  useEffect(() => () => { musicStop.current?.() }, [])

  useEffect(() => {
    setSummaryFile(null)
    if (!isSummary || !exportRef.current) return
    const element = exportRef.current; let cancelled = false; setIsPreparingShare(true)
    const timerId = window.setTimeout(() => { void toBlob(element, { backgroundColor: "#15161a", cacheBust: true, width: 360, height: 640, pixelRatio: 3 }).then((blob) => { if (!cancelled && blob) setSummaryFile(new File([blob], `teu-resumo-${stats.year}-story.png`, { type: "image/png" })) }).catch(() => { if (!cancelled) setStatusMessage(copy.imageReady) }).finally(() => { if (!cancelled) setIsPreparingShare(false) }) }, 280)
    return () => { cancelled = true; window.clearTimeout(timerId) }
  }, [activeCard, copy.imageReady, isSummary, stats.year])

  function moveCard(direction: -1 | 1) { setStatusMessage(""); setElapsed(0); setActiveCard((current) => Math.min(summaryIndex, Math.max(0, current + direction))) }
  function toggleMusic() { if (musicOn) { musicStop.current?.(); musicStop.current = null; setMusicOn(false); return }; musicStop.current = startAmbientMusic(); setMusicOn(Boolean(musicStop.current)) }
  function pointerDown(event: PointerEvent<HTMLDivElement>) { if ((event.target as HTMLElement).closest("button")) return; pointerStart.current = event.clientX; held.current = false; holdTimer.current = window.setTimeout(() => { held.current = true; setPaused(true) }, 180) }
  function pointerUp(event: PointerEvent<HTMLDivElement>) { if (holdTimer.current !== null) window.clearTimeout(holdTimer.current); holdTimer.current = null; if (held.current) { held.current = false; setPaused(false); pointerStart.current = null; return }; const start = pointerStart.current; pointerStart.current = null; if (start === null) return; const half = event.currentTarget.getBoundingClientRect().left + event.currentTarget.clientWidth / 2; moveCard(event.clientX < half ? -1 : 1) }
  function pointerCancel() { if (holdTimer.current !== null) window.clearTimeout(holdTimer.current); holdTimer.current = null; pointerStart.current = null; if (held.current) { held.current = false; setPaused(false) } }
  async function saveCurrentCard() { const element = exportRef.current; if (!element) return; setIsSaving(true); setStatusMessage(""); try { const blob = await toBlob(element, { backgroundColor: "#15161a", cacheBust: true, width: 360, height: 640, pixelRatio: 3 }); if (!blob) throw new Error("image"); downloadBlob(blob, isSummary ? `teu-resumo-${stats.year}-story.png` : `wrapped-${stats.year}-cartao-${activeCard + 1}.png`); setStatusMessage(copy.imageReady) } catch { setStatusMessage(copy.imageFail) } finally { setIsSaving(false) } }
  async function shareSummary() { if (!summaryFile) { setStatusMessage(copy.sharePreparing); return }; if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") { setStatusMessage(copy.shareNotAvailable); return }; if (!navigator.canShare({ files: [summaryFile] })) { setStatusMessage(copy.shareCantFile); return }; try { await navigator.share({ title: `${copy.wrapped} · ${stats.year}`, text: copy.summaryDetail, files: [summaryFile] }); setStatusMessage(copy.shareChoose) } catch (error) { setStatusMessage(error instanceof DOMException && error.name === "AbortError" ? copy.shareCancelled : copy.shareFailed) } }

  return <section className="fixed inset-0 z-30 flex h-[100svh] w-screen flex-col overflow-hidden bg-[#101114] sm:inset-4 sm:mx-auto sm:h-[calc(100svh-2rem)] sm:max-w-[30rem] sm:rounded-[2rem] sm:border sm:border-white/10" aria-label={`${copy.wrapped} ${stats.year}`}>
    <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
      <Button type="button" variant="ghost" onClick={onStartOver} className="min-h-10 px-2 text-xs"><RotateCcw aria-hidden="true" size={14} />{copy.newFile}</Button>
      <p className="text-xs font-medium text-zinc-300">{copy.wrapped} · {stats.year}</p>
      <div className="flex items-center"><Button type="button" variant="ghost" aria-label={musicOn ? copy.musicOn : copy.musicOff} title={musicOn ? copy.musicOn : copy.musicOff} aria-pressed={musicOn} onClick={toggleMusic} className="min-h-10 min-w-10 px-2"><Music2 aria-hidden="true" size={16} className={musicOn ? "text-lime-300" : ""} /></Button><Button type="button" variant="ghost" aria-label={paused ? copy.play : copy.pause} title={paused ? copy.play : copy.pause} aria-pressed={paused} onClick={() => setPaused((value) => !value)} disabled={activeCard === summaryIndex} className="min-h-10 min-w-10 px-2">{paused ? <Play aria-hidden="true" size={16} /> : <Pause aria-hidden="true" size={16} />}</Button></div>
    </header>
    <div className="pointer-events-none absolute inset-x-3 top-[max(3.35rem,calc(env(safe-area-inset-top)+2.5rem))] z-20 flex gap-1" role="progressbar" aria-label={copy.storyProgress} aria-valuemin={1} aria-valuemax={cards.length} aria-valuenow={activeCard + 1}>{cards.map((entry, index) => <span key={entry.label} className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/25"><span className="absolute inset-y-0 left-0 bg-lime-300" style={{ width: index < activeCard ? "100%" : index === activeCard ? `${Math.min(100, elapsed / DURATION * 100)}%` : "0%" }} /></span>)}</div>
    <div key={activeCard} onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={pointerCancel} className={`story-card relative isolate flex min-h-0 flex-1 touch-pan-y flex-col justify-between overflow-hidden bg-gradient-to-br ${card.accent} bg-zinc-900 px-7 pb-[max(8.5rem,calc(env(safe-area-inset-bottom)+7.5rem))] pt-[max(6rem,calc(env(safe-area-inset-top)+5.5rem))] sm:rounded-[2rem]`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 -z-10 size-64 rounded-full border border-white/10" /><div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-72 rounded-full border border-white/10" />
      <header className="flex items-center justify-between gap-3"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-300">{isSummary ? copy.summaryLabel : `${copy.introLabel} · ${stats.year}`}</p><span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] tabular-nums text-zinc-300">{String(activeCard + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}</span></header>
      {isSummary ? <SummaryContent stats={stats} copy={copy} locale={locale} /> : <div className="pointer-events-none py-5"><div className="mb-5 grid size-11 place-items-center rounded-xl border border-white/10 bg-white/8 text-lime-200"><CardIcon aria-hidden="true" size={21} strokeWidth={1.8} /></div><h2 className="mb-3 text-xs font-medium text-zinc-300">{card.label}</h2><p className={`whitespace-pre-line font-semibold leading-[0.98] tracking-[-0.06em] text-white ${card.isLong ? "break-words text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}`}>{card.value}</p><p className="mt-4 max-w-sm text-xs leading-5 text-zinc-300">{card.detail}</p></div>}
      <footer className="flex items-end justify-between gap-4"><p className="text-[10px] font-medium text-zinc-400">{isSummary ? copy.summaryFooter : copy.statFooter}</p><CardIcon aria-hidden="true" className="shrink-0 text-lime-200/70" size={16} /></footer>
    </div>
    <div aria-hidden="true" style={{ position: "fixed", left: "-10000px", top: 0, width: 360, height: 640, pointerEvents: "none" }}>
      <div ref={exportRef} className={`story-card relative isolate flex h-[640px] w-[360px] flex-col justify-between overflow-hidden bg-gradient-to-br ${card.accent} bg-zinc-900 p-6 text-white`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 -z-10 size-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-72 rounded-full border border-white/10" />
        <header className="flex items-center justify-between gap-3"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-300">{isSummary ? copy.summaryLabel : `${copy.introLabel} · ${stats.year}`}</p><span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] tabular-nums text-zinc-300">{String(activeCard + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}</span></header>
        {isSummary ? <SummaryContent stats={stats} copy={copy} locale={locale} /> : <div className="py-5"><div className="mb-5 grid size-11 place-items-center rounded-xl border border-white/10 bg-white/8 text-lime-200"><CardIcon aria-hidden="true" size={21} strokeWidth={1.8} /></div><h2 className="mb-3 text-xs font-medium text-zinc-300">{card.label}</h2><p className={`whitespace-pre-line font-semibold leading-[0.98] tracking-[-0.06em] text-white ${card.isLong ? "break-words text-4xl" : "text-6xl"}`}>{card.value}</p><p className="mt-4 max-w-sm text-xs leading-5 text-zinc-300">{card.detail}</p></div>}
        <footer className="text-[10px] font-medium text-zinc-400">{isSummary ? copy.summaryFooter : copy.statFooter}</footer>
      </div>
    </div>
    <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#101114] via-[#101114]/95 to-transparent px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-8">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-2"><Button type="button" variant="secondary" onClick={() => moveCard(-1)} disabled={activeCard === 0} aria-label={copy.previousLabel} className="min-h-11 gap-1.5 px-2.5 text-xs"><ArrowLeft aria-hidden="true" size={15} /><span className="hidden min-[360px]:inline">{copy.previous}</span></Button><Button type="button" variant="secondary" onClick={saveCurrentCard} disabled={isSaving} className="min-h-11 gap-1.5 px-2.5 text-xs"><Download aria-hidden="true" size={15} />{isSaving ? copy.saving : copy.save}</Button><Button type="button" variant="secondary" onClick={() => moveCard(1)} disabled={activeCard === summaryIndex} aria-label={copy.nextLabel} className="min-h-11 gap-1.5 px-2.5 text-xs"><span className="hidden min-[360px]:inline">{copy.next}</span><ArrowRight aria-hidden="true" size={15} /></Button></div>
      {isSummary && <div className="mx-auto mt-2 max-w-xl"><Button type="button" onClick={shareSummary} disabled={isPreparingShare} className="min-h-11 w-full"><Share2 aria-hidden="true" size={17} />{isPreparingShare ? copy.sharing : copy.share}</Button><p className="mt-1 text-center text-[10px] leading-4 text-zinc-500">{copy.shareHint}</p></div>}
      <p role="status" aria-live="polite" className="min-h-4 text-center text-[10px] text-zinc-400">{statusMessage}</p>
    </div>
    {reducedMotion && <span className="sr-only">{copy.pause}</span>}
  </section>
}

function SummaryContent({ stats, copy, locale }: { stats: WrappedStats; copy: Messages; locale: Locale }) {
  const summaryItems = [{ label: copy.videosShort, value: formatCount(stats.watchedVideos, locale) }, { label: copy.time, value: formatEstimatedTime(stats.estimatedSeconds, copy) }, { label: copy.likesShort, value: formatCount(stats.likedVideos, locale) }, { label: copy.messages, value: formatCount(stats.totalMessages, locale) }, { label: copy.activeDays, value: formatCount(stats.activeDays, locale) }, { label: copy.longestStreak, value: `${formatCount(stats.longestStreak, locale)} ${copy.dayUnit}` }]
  const siteUrl = SHARE_URL
  const tagline = locale === "pt-PT" ? "O feed chamou-lhe dedicação." : "The feed called it dedication."
  const siteLabel = locale === "pt-PT" ? "Faz o teu Wrapped em" : "Make your Wrapped at"
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-lime-200">{copy.summaryHeading}</p>
      <h2 className="mt-2 text-[2.4rem] font-semibold leading-[0.95] tracking-[-0.065em] text-white">{copy.summaryTitle}<span className="mt-1 block text-lime-200">{stats.year}</span></h2>
      <p className="mt-2 text-xs text-zinc-300">{tagline}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        {summaryItems.map((item, index) => <div key={item.label} className={`min-h-[4rem] rounded-xl border px-3 py-2.5 ${index === 0 ? "border-lime-200/30 bg-lime-200/[0.1]" : "border-white/10 bg-black/25"}`}><dt className="text-[10px] font-medium leading-tight text-zinc-400">{item.label}</dt><dd className="mt-1 break-words text-lg font-bold leading-tight tracking-[-0.03em] text-white">{item.value}</dd></div>)}
      </dl>
      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"><div className="min-w-0"><p className="text-[9px] font-medium text-zinc-400">{copy.topChat}</p><p className="mt-0.5 truncate text-xs font-semibold text-white">{stats.topConversation ? `@${stats.topConversation.username}` : copy.noChats}</p></div>{stats.topConversation && <span className="shrink-0 rounded-full bg-lime-200/10 px-2 py-1 text-[9px] font-semibold text-lime-100">{formatCount(stats.topConversation.messages, locale)}</span>}</div>
      <div className="mt-3 border-t border-white/10 pt-2.5"><span className="text-[9px] font-medium uppercase tracking-[0.12em] text-zinc-400">{siteLabel}</span><p className="mt-1 break-all text-base font-bold tracking-[-0.025em] text-lime-200">{siteUrl}</p></div>
    </div>
  )
}
