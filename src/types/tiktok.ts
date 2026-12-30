export interface ConversationSummary {
  username: string
  messages: number
}

export interface DayActivity {
  date: string
  count: number
}

export interface WrappedStats {
  year: number
  watchedVideos: number
  likedVideos: number
  totalMessages: number
  topConversation: ConversationSummary | null
  estimatedSeconds: number | null
  activeDays: number
  busiestDay: DayActivity | null
  busiestMonth: number | null
  busiestMonthVideos: number
  busiestHour: number | null
  busiestHourVideos: number
  lateNightVideos: number
  averageVideosPerActiveDay: number
  longestStreak: number
}
