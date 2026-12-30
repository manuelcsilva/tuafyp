import { useRef, useState, type FormEvent } from "react"
import { FileArchive, FileJson2, LockKeyhole, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { calculateWrapped } from "@/lib/calculateWrapped"
import { readTikTokExport } from "@/lib/tiktokExport"
import type { WrappedStats } from "@/types/tiktok"
import type { Messages } from "@/i18n/translations"

interface UploadFormProps {
  onComplete: (stats: WrappedStats) => void
  copy: Messages
}

export function UploadForm({ onComplete, copy }: UploadFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) return

    setError("")
    setIsLoading(true)

    try {
      const data = await readTikTokExport(file)
      const stats = calculateWrapped(data)

      if (!stats) {
        throw new Error(copy.badData)
      }

      onComplete(stats)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : copy.readError)
    } finally {
      setIsLoading(false)
    }
  }

  function clearFile() {
    setFile(null)
    setError("")
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <section className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-zinc-900/80 p-5 shadow-2xl shadow-black/30 sm:p-8">
      <div className="mb-6 flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime-300 text-zinc-950">
          <Sparkles aria-hidden="true" size={22} />
        </div>
        <div>
          <h2 id="upload-title" className="text-xl font-semibold text-white">{copy.uploadTitle}</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">{copy.uploadDescription}</p>
        </div>
      </div>

      <form aria-labelledby="upload-title" onSubmit={handleSubmit}>
        <label htmlFor="tiktok-export" className="mb-2 block text-sm font-medium text-zinc-200">
          {copy.fileLabel}
        </label>
        <p id="upload-hint" className="mb-3 text-xs leading-5 text-zinc-500">
          {copy.fileHint}
        </p>
        <input
          ref={inputRef}
          id="tiktok-export"
          name="tiktokExport"
          type="file"
          accept=".zip,.json,application/zip,application/json"
          aria-describedby="upload-hint"
          required
          onChange={(event) => {
            setFile(event.currentTarget.files?.[0] ?? null)
            setError("")
          }}
          className="block min-h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-300 file:mr-3 file:min-h-9 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:font-medium file:text-white hover:file:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
        />

        {file && (
          <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-400">
            <span className="flex min-w-0 items-center gap-2 truncate">
              {file.name.toLowerCase().endsWith(".zip") ? (
                <FileArchive aria-hidden="true" size={15} />
              ) : (
                <FileJson2 aria-hidden="true" size={15} />
              )}
              <span className="truncate">{file.name}</span>
              <span className="shrink-0">· {(file.size / (1024 * 1024)).toFixed(1)} MB</span>
            </span>
            <button
              type="button"
              onClick={clearFile}
              className="min-h-8 shrink-0 rounded-lg px-2 text-zinc-400 underline decoration-white/20 underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-lime-300"
            >
              {copy.remove}
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <Button type="submit" disabled={!file || isLoading} className="mt-5 w-full">
          {isLoading ? copy.loading : copy.create}
        </Button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs leading-5 text-zinc-500">
        <LockKeyhole aria-hidden="true" size={14} className="shrink-0" />
        {copy.localPrivacy}
      </p>
    </section>
  )
}
