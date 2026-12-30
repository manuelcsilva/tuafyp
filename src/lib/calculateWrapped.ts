import type { ConversationSummary, WrappedStats } from "@/types/tiktok"

type JsonRecord = Record<string, unknown>

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : null
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function atPath(value: unknown, ...keys: string[]): unknown {
  let current: unknown = value
  for (const key of keys) {
    const record = asRecord(current)
    if (!record) return undefined
    current = record[key]
  }
  return current
}

/** TikTok uses both `YYYY-MM-DD HH:mm:ss` and `... UTC` date strings. */
function readTimestamp(value: unknown): number | null {
  if (typeof value !== "string" || value.trim() === "") return null

  const normalized = value.trim().replace(/\s+UTC$/i, "Z").replace(" ", "T")
  const timestamp = Date.parse(normalized)
  return Number.isNaN(timestamp) ? null : timestamp
}

function dateYear(timestamp: number): number {
  return new Date(timestamp).getFullYear()
}

function latestYearIn(records: unknown[], key: string, latestYear: number): number {
  let newestYear = latestYear
  for (const item of records) {
    const timestamp = readTimestamp(asRecord(item)?.[key])
    if (timestamp !== null) newestYear = Math.max(newestYear, dateYear(timestamp))
  }
  return newestYear
}

function getConversationName(key: string): string {
  return key.replace(/^Chat History with\s*/i, "").replace(/:\s*$/, "").trim()
}

/** Estimate watched time by summing short gaps between consecutive view events. */
function estimateWatchedSeconds(timestamps: number[]): number | null {
  if (timestamps.length < 2) return null

  timestamps.sort((first, second) => first - second)
  const maximumGap = 30 * 60 * 1000
  const maximumCredit = 5 * 60 * 1000
  let estimatedMilliseconds = 0

  for (let index = 1; index < timestamps.length; index += 1) {
    const gap = timestamps[index] - timestamps[index - 1]
    if (gap > 0 && gap <= maximumGap) {
      estimatedMilliseconds += Math.min(gap, maximumCredit)
    }
  }

  return Math.round(estimatedMilliseconds / 1000)
}

export function calculateWrapped(data: JsonRecord): WrappedStats | null {
  const watchedRows = asArray(atPath(data, "Your Activity", "Watch History", "VideoList"))
  const likedRows = asArray(atPath(data, "Likes and Favorites", "Like List", "ItemFavoriteList"))
  const chats = asRecord(atPath(data, "Direct Message", "Direct Messages", "ChatHistory")) ?? {}

  let year = latestYearIn(watchedRows, "Date", 0)
  year = latestYearIn(likedRows, "date", year)

  for (const messages of Object.values(chats)) {
    year = latestYearIn(asArray(messages), "Date", year)
  }

  if (year === 0) return null

  const yearTimestamps: number[] = []
  const countsByDay = new Map<string, number>()
  const countsByMonth = new Map<number, number>()
  const countsByHour = new Map<number, number>()
  let lateNightVideos = 0
  let watchedVideos = 0
  for (const row of watchedRows) {
    const timestamp = readTimestamp(asRecord(row)?.Date)
    if (timestamp !== null && dateYear(timestamp) === year) {
      yearTimestamps.push(timestamp)
      watchedVideos += 1
      const date = new Date(timestamp)
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      countsByDay.set(dateKey, (countsByDay.get(dateKey) ?? 0) + 1)
      countsByMonth.set(date.getMonth() + 1, (countsByMonth.get(date.getMonth() + 1) ?? 0) + 1)
      countsByHour.set(date.getHours(), (countsByHour.get(date.getHours()) ?? 0) + 1)
      if (date.getHours() < 6) lateNightVideos += 1
    }
  }

  const busiestDayEntry = [...countsByDay.entries()].sort((a, b) => b[1] - a[1])[0]
  const busiestMonth = [...countsByMonth.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const busiestHour = [...countsByHour.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const busiestMonthVideos = busiestMonth === null ? 0 : countsByMonth.get(busiestMonth) ?? 0
  const busiestHourVideos = busiestHour === null ? 0 : countsByHour.get(busiestHour) ?? 0
  const orderedDays = [...countsByDay.keys()].sort()
  let longestStreak = 0
  let streak = 0
  let previousDay = ""
  for (const day of orderedDays) {
    const [dayYear, month, date] = day.split("-").map(Number)
    const currentDate = new Date(Date.UTC(dayYear, month - 1, date))
    const priorDate = previousDay ? new Date(`${previousDay}T00:00:00Z`) : null
    streak = priorDate && currentDate.getTime() - priorDate.getTime() === 86_400_000 ? streak + 1 : 1
    longestStreak = Math.max(longestStreak, streak)
    previousDay = day
  }

  const likedVideos = likedRows.reduce<number>((count, row) => {
    const timestamp = readTimestamp(asRecord(row)?.date)
    return timestamp !== null && dateYear(timestamp) === year ? count + 1 : count
  }, 0)

  let totalMessages = 0
  let topConversation: ConversationSummary | null = null

  for (const [chatKey, unknownMessages] of Object.entries(chats)) {
    const username = getConversationName(chatKey)
    if (!username) continue

    let messagesThisYear = 0
    for (const message of asArray(unknownMessages)) {
      const timestamp = readTimestamp(asRecord(message)?.Date)
      if (timestamp !== null && dateYear(timestamp) === year) messagesThisYear += 1
    }

    totalMessages += messagesThisYear
    if (!topConversation || messagesThisYear > topConversation.messages) {
      topConversation = { username, messages: messagesThisYear }
    }
  }

  if (topConversation?.messages === 0) topConversation = null

  return {
    year,
    watchedVideos,
    likedVideos,
    totalMessages,
    topConversation,
    estimatedSeconds: estimateWatchedSeconds(yearTimestamps),
    activeDays: countsByDay.size,
    busiestDay: busiestDayEntry ? { date: busiestDayEntry[0], count: busiestDayEntry[1] } : null,
    busiestMonth,
    busiestMonthVideos,
    busiestHour: busiestHour,
    busiestHourVideos,
    lateNightVideos,
    averageVideosPerActiveDay: countsByDay.size ? watchedVideos / countsByDay.size : 0,
    longestStreak,
  }
}
