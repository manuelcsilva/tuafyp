import JSZip from "jszip"

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Reads the TikTok JSON export, directly or from inside its ZIP file. */
export async function readTikTokExport(file: File): Promise<JsonRecord> {
  const fileName = file.name.toLowerCase()
  let contents: string

  if (fileName.endsWith(".json")) {
    contents = await file.text()
  } else if (fileName.endsWith(".zip")) {
    let archive: JSZip

    try {
      archive = await JSZip.loadAsync(file)
    } catch {
      throw new Error("Não consegui abrir este ZIP. Confirma que é um export do TikTok.")
    }

    const jsonFile = Object.values(archive.files).find(
      (entry) => !entry.dir && entry.name.split("/").at(-1) === "user_data_tiktok.json",
    )

    if (!jsonFile) {
      throw new Error("Não encontrei user_data_tiktok.json dentro do ZIP.")
    }

    contents = await jsonFile.async("string")
  } else {
    throw new Error("Escolhe um ficheiro ZIP ou JSON exportado pelo TikTok.")
  }

  try {
    const data: unknown = JSON.parse(contents)
    if (!isRecord(data)) {
      throw new Error()
    }
    return data
  } catch {
    throw new Error("O ficheiro não contém um JSON válido do TikTok.")
  }
}
