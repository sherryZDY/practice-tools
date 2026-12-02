import { useMemo, useState } from 'react'
import { CalendarCheck, Flame, Clock3, CalendarDays, Minus, Plus, Star } from 'lucide-react'
import {
  loadLog, saveLog, todayKey, currentStreak, totalMinutes, monthCount, weekMinutes,
  type PracticeLog, type PracticeEntry,
} from '@/lib/store'

const MOODS: { id: PracticeEntry['mood']; label: string; color: string; face: 'happy' | 'ok' | 'tough' }[] = [
  { id: 'great', label: '拉得很棒', color: '#6DBA8D', face: 'happy' },
  { id: 'ok', label: '还不错', color: '#EDC31C', face: 'ok' },
  { id: 'tough', label: '有点难', color: '#F28482', face: 'tough' },
]

function MoodFace({ face, color, size = 44 }: { face: 'happy' | 'ok' | 'tough'; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" fill={color} stroke="hsl(var(--foreground))" strokeWidth="2.5" />
      <circle cx="17" cy="20" r="2.4" fill="hsl(var(--foreground))" />
      <circle cx="31" cy="20" r="2.4" fill="hsl(var(--foreground))" />
      {face === 'happy' && <path d="M15 29 Q24 37 33 29" fill="none" stroke="hsl(var(--foreground))" strokeWidth="2.5" strokeLinecap="round" />}
      {face === 'ok' && <line x1="16" y1="31" x2="32" y2="31" stroke="hsl(var(--foreground))" strokeWidth="2.5" strokeLinecap="round" />}
      {face === 'tough' && <path d="M15 33 Q24 26 33 33" fill="none" stroke="hsl(var(--foreground))" strokeWidth="2.5" strokeLinecap="round" />}
    </svg>
  )
}

export default function Practice() {
  const [log, setLog] = useState<PracticeLog>(() => loadLog())
  const [minutes, setMinutes] = useState(20)
  const [mood, setMood] = useState<PracticeEntry['mood']>('great')
  const [justSaved, setJustSaved] = useState(false)

  const today = todayKey()
  const todayEntry = log[today]
  const streak = currentStreak(log)
  const total = totalMinutes(log)
  const month = monthCount(log)
  const week = useMemo(() => weekMinutes(log), [log])
  const maxWeek = Math.max(30, ...week.map((w) => w.minutes))

  const checkIn = () => {
    const next = { ...log, [today]: { minutes, mood } }
    saveLog(next)
    setLog(next)
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 2200)
  }

  const removeToday = () => {
    const next = { ...log }
    delete next[today]
    saveLog(next)
    setLog(next)
  }

  // 本月日历
  const now = new Date()
  const year = now.getFullYear()
  const monthIdx = now.getMonth()
  const firstDay = new Date(year, monthIdx, 1).getDay()
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* 统计 */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { icon: Flame, label: '连续打卡', value: `${streak} 天`, tilt: 'tilt-l' },
          { icon: Clock3, label: '累计练琴', value: `${total} 分钟`, tilt: '' },
          { icon: CalendarDays, label: '本月打卡', value: `${month} 次`, tilt: 'tilt-r' },
        ].map((s) => (
          <div key={s.label} className={`sticker ${s.tilt} p-3 sm:p-5 text-center`}>
            <s.icon className="w-6 h-6 mx-auto mb-1" aria-hidden style={{ color: 'hsl(var(--tool-practice))' }} />
            <div className="font-display text-xl sm:text-2xl leading-tight">{s.value}</div>
            <div className="text-xs sm:text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      {/* 本周柱状图 */}
      <div className="sticker tilt-r p-5">
        <h3 className="font-display text-lg mb-3">最近七天</h3>
        <div className="flex items-end gap-2 h-28" role="img" aria-label="最近七天练习时长柱状图">
          {week.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <span className="text-xs tabular-nums text-muted-foreground">{d.minutes > 0 ? d.minutes : ''}</span>
              <div
                className="w-full max-w-9 rounded-t-xl border-2 border-foreground transition-all duration-300"
                style={{
                  height: `${Math.max(6, (d.minutes / maxWeek) * 80)}px`,
                  background: d.minutes > 0
                    ? d.isToday
                      ? 'linear-gradient(180deg, hsl(var(--tool-practice)), hsl(var(--tool-practice-deep)))'
                      : 'hsl(var(--tool-practice) / 0.45)'
                    : 'transparent',
                  borderStyle: d.minutes > 0 ? 'solid' : 'dashed',
                  opacity: d.minutes > 0 ? 1 : 0.35,
                }}
              />
              <span className={`text-xs ${d.isToday ? 'font-bold' : 'text-muted-foreground'}`}>{d.isToday ? '今天' : d.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 打卡表单 */}
      <div className="sticker tilt-l p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-lg flex items-center gap-2">
          <CalendarCheck className="w-5 h-5" aria-hidden style={{ color: 'hsl(var(--tool-practice))' }} />
          {todayEntry ? '今天已打卡，可以更新哦' : '今天练琴了吗？'}
        </h3>

        {todayEntry && !justSaved && (
          <p className="text-sm text-muted-foreground">
            已记录：{todayEntry.minutes} 分钟 · {MOODS.find((m) => m.id === todayEntry.mood)?.label}
          </p>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">练了多久</span>
            <span className="font-display text-2xl tabular-nums">{minutes} 分钟</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setMinutes((m) => Math.max(5, m - 5))} className="pill-btn bg-card min-w-[48px] px-0" aria-label="减少 5 分钟">
              <Minus className="w-5 h-5" aria-hidden />
            </button>
            <input
              type="range" min={5} max={120} step={5} value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="flex-1 h-12 cursor-pointer accent-[hsl(var(--tool-practice-deep))]"
              aria-label="练习时长（分钟）"
            />
            <button onClick={() => setMinutes((m) => Math.min(120, m + 5))} className="pill-btn bg-card min-w-[48px] px-0" aria-label="增加 5 分钟">
              <Plus className="w-5 h-5" aria-hidden />
            </button>
          </div>
        </div>

        <div>
          <span className="text-sm text-muted-foreground">今天拉得怎么样</span>
          <div className="flex gap-3 mt-2" role="radiogroup" aria-label="今天的心情">
            {MOODS.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mood === m.id}
                onClick={() => setMood(m.id)}
                className={`flex-1 rounded-3xl border-2 py-3 flex flex-col items-center gap-1.5 transition-all duration-150 min-h-[44px] ${
                  mood === m.id ? 'border-foreground bg-card scale-[1.03]' : 'border-foreground/30 bg-card/50 hover:border-foreground/60'
                }`}
              >
                <MoodFace face={m.face} color={m.color} />
                <span className="text-sm">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={checkIn}
          className="pill-btn text-white w-full text-xl min-h-[60px]"
          style={{ background: 'linear-gradient(135deg, hsl(var(--tool-practice)), hsl(var(--tool-practice-deep)))' }}
        >
          <Star className="w-5 h-5" aria-hidden />
          {justSaved ? '打卡成功！' : todayEntry ? '更新打卡' : '今日打卡'}
        </button>
        {justSaved && (
          <p className="text-center font-display text-lg pop" style={{ color: '#47A0A0' }} aria-live="polite">
            太棒了，明天也要继续哦！
          </p>
        )}
        {todayEntry && !justSaved && (
          <button
            onClick={removeToday}
            className="mx-auto block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors min-h-[44px] px-2"
          >
            点错了？删除今天的打卡
          </button>
        )}
      </div>

      {/* 月历 */}
      <div className="sticker tilt-r p-5">
        <h3 className="font-display text-lg mb-3">{year} 年 {monthIdx + 1} 月</h3>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-1">
          {['日', '一', '二', '三', '四', '五', '六'].map((d) => <span key={d} className="py-1">{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <span key={`e${i}`} />
            const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
            const entry = log[key]
            const isToday = key === today
            const moodColor = entry ? MOODS.find((m) => m.id === entry.mood)?.color : undefined
            return (
              <div
                key={key}
                title={entry ? `${entry.minutes} 分钟` : undefined}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm border-2 ${
                  isToday ? 'border-foreground font-bold' : 'border-transparent'
                }`}
                style={entry ? { background: `${moodColor}55`, borderColor: moodColor } : undefined}
              >
                {d}
                {entry && <span className="block w-1.5 h-1.5 rounded-full mt-0.5" style={{ background: moodColor }} />}
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        打卡记录保存在这台设备的浏览器里，换设备或清除浏览器数据后不会同步。
      </p>
    </div>
  )
}
