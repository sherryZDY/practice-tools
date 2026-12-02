// 练习打卡数据（localStorage，仅保存在当前浏览器）
export interface PracticeEntry {
  minutes: number
  mood: 'great' | 'ok' | 'tough'
  note?: string
}

export type PracticeLog = Record<string, PracticeEntry> // key: YYYY-MM-DD

const STORAGE_KEY = 'erhu-practice-log-v1'

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function loadLog(): PracticeLog {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PracticeLog
    return typeof parsed === 'object' && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

export function saveLog(log: PracticeLog): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(log))
}

export function currentStreak(log: PracticeLog): number {
  let streak = 0
  const d = new Date()
  // 今天没打卡不算断签，从昨天往前数
  if (!log[todayKey(d)]) d.setDate(d.getDate() - 1)
  while (log[todayKey(d)]) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export function totalMinutes(log: PracticeLog): number {
  return Object.values(log).reduce((s, e) => s + (e.minutes || 0), 0)
}

export function monthCount(log: PracticeLog, d = new Date()): number {
  const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  return Object.keys(log).filter((k) => k.startsWith(prefix)).length
}

export function weekMinutes(log: PracticeLog): { label: string; minutes: number; isToday: boolean }[] {
  const out: { label: string; minutes: number; isToday: boolean }[] = []
  const names = ['日', '一', '二', '三', '四', '五', '六']
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const e = log[todayKey(d)]
    out.push({ label: names[d.getDay()], minutes: e?.minutes ?? 0, isToday: i === 0 })
  }
  return out
}
