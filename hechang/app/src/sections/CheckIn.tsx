import { useMemo, useState } from 'react'
import { CalendarCheck, Flame, Smile, Meh, Frown, Star, Trash2 } from 'lucide-react'
import { playCheer } from '@/lib/audio'

type Mood = 'great' | 'ok' | 'hard'
interface Entry { minutes: number; mood: Mood }
type Store = Record<string, Entry>

const LS_KEY = 'choir-checkin-v1'
const MOODS: Array<{ id: Mood; label: string; icon: typeof Smile }> = [
  { id: 'great', label: '唱得超开心', icon: Smile },
  { id: 'ok', label: '还不错', icon: Meh },
  { id: 'hard', label: '有点难', icon: Frown },
]
const DURATIONS = [10, 15, 20, 30, 45]

function todayStr(offset = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function load(): Store {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') as Store
  } catch {
    return {}
  }
}

export default function CheckIn() {
  const [store, setStore] = useState<Store>(load)
  const [minutes, setMinutes] = useState(20)
  const [mood, setMood] = useState<Mood>('great')
  const [justSaved, setJustSaved] = useState(false)

  const save = (next: Store) => {
    setStore(next)
    localStorage.setItem(LS_KEY, JSON.stringify(next))
  }

  const checkIn = () => {
    const t = todayStr()
    const prev = store[t]
    save({ ...store, [t]: { minutes: (prev?.minutes ?? 0) + minutes, mood } })
    playCheer()
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 2500)
  }

  const stats = useMemo(() => {
    const days = Object.keys(store)
    const totalMin = days.reduce((s, k) => s + store[k].minutes, 0)
    // 连续天数：从今天或昨天往前数
    let streak = 0
    let start = store[todayStr()] ? 0 : -1
    if (start === -1 && !store[todayStr(-1)]) start = -2 // 昨天也没打，连续为 0
    if (start >= -1) {
      let i = start
      while (store[todayStr(i)]) {
        streak++
        i--
      }
    }
    return { totalDays: days.length, totalMin, streak }
  }, [store])

  // 本周（周一到周日）
  const week = useMemo(() => {
    const now = new Date()
    const dow = (now.getDay() + 6) % 7 // 周一=0
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(now.getDate() - dow + i)
      const p = (n: number) => String(n).padStart(2, '0')
      const key = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
      return { key, label: '一二三四五六日'[i], entry: store[key], future: d > now }
    })
  }, [store])
  const weekMax = Math.max(30, ...week.map((d) => d.entry?.minutes ?? 0))

  // 本月日历
  const month = useMemo(() => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    const first = new Date(y, m, 1)
    const daysIn = new Date(y, m + 1, 0).getDate()
    const blanks = (first.getDay() + 6) % 7
    return { y, m: m + 1, daysIn, blanks }
  }, [])

  const todayEntry = store[todayStr()]

  return (
    <div className="space-y-6">
      {/* 打卡 */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--coral)' }}>
            <CalendarCheck size={14} /> 今天打卡
          </span>
          <h3 className="font-display text-lg">今天练唱了吗？</h3>
        </div>

        {justSaved && (
          <div className="animate-star-pop sticker-sm my-3 px-5 py-2 text-center font-display text-lg" style={{ background: 'var(--sunny)' }} role="status">
            <Star size={18} className="inline -mt-1" fill="currentColor" /> 打卡成功！明天也要来哦
          </div>
        )}

        <p className="text-sm font-bold mt-3 mb-2">唱了多久？</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {DURATIONS.map((d) => (
            <button
              key={d}
              className="btn-chunky !min-h-[44px] !py-1.5 !px-4"
              style={minutes === d ? { background: 'var(--coral)' } : undefined}
              onClick={() => setMinutes(d)}
              aria-pressed={minutes === d}
            >
              {d} 分钟
            </button>
          ))}
        </div>

        <p className="text-sm font-bold mb-2">感觉怎么样？</p>
        <div className="flex flex-wrap gap-2 mb-5">
          {MOODS.map((mo) => {
            const Icon = mo.icon
            return (
              <button
                key={mo.id}
                className="btn-chunky !min-h-[44px] !py-1.5 !px-4"
                style={mood === mo.id ? { background: 'var(--coral)' } : undefined}
                onClick={() => setMood(mo.id)}
                aria-pressed={mood === mo.id}
              >
                <Icon size={18} /> {mo.label}
              </button>
            )
          })}
        </div>

        <button className="btn-chunky is-primary w-full sm:w-auto" onClick={checkIn}>
          <CalendarCheck size={18} /> {todayEntry ? '再记一次（今天已打卡）' : '盖章打卡！'}
        </button>
      </div>

      {/* 成就 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="sticker-sm p-4 text-center" style={{ background: 'var(--sunny)' }}>
          <Flame size={22} className="mx-auto mb-1" />
          <div className="font-display text-2xl">{stats.streak}</div>
          <div className="text-xs font-bold">连续打卡（天）</div>
        </div>
        <div className="sticker-sm p-4 text-center">
          <CalendarCheck size={22} className="mx-auto mb-1" />
          <div className="font-display text-2xl">{stats.totalDays}</div>
          <div className="text-xs font-bold">打卡总天数</div>
        </div>
        <div className="sticker-sm p-4 text-center">
          <Star size={22} className="mx-auto mb-1" />
          <div className="font-display text-2xl">{stats.totalMin}</div>
          <div className="text-xs font-bold">累计练唱（分钟）</div>
        </div>
      </div>

      {/* 本周 */}
      <div className="sticker p-5">
        <h3 className="font-display text-lg mb-4">这一周</h3>
        <div className="flex items-end justify-between gap-2 h-36" role="img" aria-label="本周每天练唱时长柱状图">
          {week.map((d) => {
            const mins = d.entry?.minutes ?? 0
            const h = mins > 0 ? Math.max(12, (mins / weekMax) * 100) : 4
            return (
              <div key={d.key} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                {mins > 0 && <span className="text-[10px] font-bold">{mins}</span>}
                <div
                  className="w-full max-w-[40px] rounded-t-xl border-2"
                  style={{
                    height: `${h}%`,
                    borderColor: 'var(--ink)',
                    background: mins > 0 ? (d.key === todayStr() ? 'var(--salmon)' : 'var(--coral)') : 'transparent',
                    borderStyle: mins > 0 ? 'solid' : 'dashed',
                    opacity: d.future ? 0.35 : 1,
                  }}
                />
                <span className="text-xs font-bold">周{d.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* 月历 */}
      <div className="sticker p-5">
        <h3 className="font-display text-lg mb-3">{month.y} 年 {month.m} 月</h3>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold mb-1" style={{ opacity: 0.6 }}>
          {'一二三四五六日'.split('').map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: month.blanks }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: month.daysIn }, (_, i) => {
            const day = i + 1
            const p = (n: number) => String(n).padStart(2, '0')
            const key = `${month.y}-${p(month.m)}-${p(day)}`
            const e = store[key]
            const isToday = key === todayStr()
            const MoodIcon = e ? MOODS.find((mo) => mo.id === e.mood)!.icon : null
            return (
              <div
                key={key}
                className="aspect-square rounded-xl border-2 flex flex-col items-center justify-center text-xs font-bold"
                style={{
                  borderColor: isToday ? 'var(--ink)' : 'rgba(86,62,121,0.25)',
                  background: e ? 'var(--coral)' : '#fffdf9',
                  boxShadow: isToday ? '2px 2px 0 rgba(86,62,121,0.9)' : 'none',
                }}
                title={e ? `${e.minutes} 分钟` : '未打卡'}
              >
                <span>{day}</span>
                {MoodIcon && <MoodIcon size={12} aria-label="已打卡" />}
              </div>
            )
          })}
        </div>
      </div>

      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--sunny)' }}>
        <strong>说明：</strong>打卡记录保存在这台设备的浏览器里，换设备看不到哦。
        {stats.totalDays > 0 && (
          <button
            className="ml-2 inline-flex items-center gap-1 underline underline-offset-2"
            onClick={() => {
              if (window.confirm('要清空所有打卡记录吗？清空后找不回来啦。')) save({})
            }}
          >
            <Trash2 size={13} /> 清空记录
          </button>
        )}
      </div>
    </div>
  )
}
