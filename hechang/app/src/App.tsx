import { useState } from 'react'
import { Ear, Timer, Wind, CalendarCheck, Music2, KeyRound, BookOpen } from 'lucide-react'
import PitchMatch from '@/sections/PitchMatch'
import KeyScale from '@/sections/KeyScale'
import Reading from '@/sections/Reading'
import Rhythm from '@/sections/Rhythm'
import Warmup from '@/sections/Warmup'
import CheckIn from '@/sections/CheckIn'

type Tab = 'pitch' | 'key' | 'reading' | 'rhythm' | 'warmup' | 'checkin'

const TABS: Array<{ id: Tab; label: string; short: string; icon: typeof Ear; color: string; darkText?: boolean }> = [
  { id: 'pitch', label: '小耳朵练音准', short: '音准', icon: Ear, color: 'var(--salmon)' },
  { id: 'key', label: '调号小楼梯', short: '调号', icon: KeyRound, color: 'var(--lilac)', darkText: true },
  { id: 'reading', label: '乐理小课堂', short: '乐理', icon: BookOpen, color: 'var(--sky)', darkText: true },
  { id: 'rhythm', label: '节奏拍拍手', short: '节奏', icon: Timer, color: 'var(--sunny)', darkText: true },
  { id: 'warmup', label: '练声小火车', short: '练声', icon: Wind, color: 'var(--sage)' },
  { id: 'checkin', label: '唱歌打卡', short: '打卡', icon: CalendarCheck, color: 'var(--coral)', darkText: true },
]

/** 合唱小标志：三个张嘴歌唱的小团员 + 音符 */
function ChoirMark({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden>
      <circle cx="28" cy="52" r="16" fill="#F5CAC3" stroke="#563E79" strokeWidth="3.5" />
      <circle cx="62" cy="46" r="18" fill="#FFCE80" stroke="#563E79" strokeWidth="3.5" />
      <circle cx="44" cy="66" r="15" fill="#84A59D" stroke="#563E79" strokeWidth="3.5" />
      {/* 眼睛 */}
      <circle cx="23" cy="48" r="2" fill="#563E79" />
      <circle cx="33" cy="48" r="2" fill="#563E79" />
      <circle cx="56" cy="42" r="2" fill="#563E79" />
      <circle cx="68" cy="42" r="2" fill="#563E79" />
      <circle cx="39" cy="62" r="2" fill="#563E79" />
      <circle cx="49" cy="62" r="2" fill="#563E79" />
      {/* 唱歌的嘴 */}
      <ellipse cx="28" cy="57" rx="4" ry="5" fill="#563E79" />
      <ellipse cx="62" cy="51" rx="4.5" ry="5.5" fill="#563E79" />
      <ellipse cx="44" cy="71" rx="3.5" ry="4.5" fill="#563E79" />
      {/* 音符 */}
      <g stroke="#563E79" strokeWidth="3" strokeLinecap="round">
        <path d="M78 18 v14" />
        <path d="M78 18 q8 2 8 8" />
      </g>
      <circle cx="75" cy="34" r="4.5" fill="#F28482" stroke="#563E79" strokeWidth="3" />
      <g stroke="#563E79" strokeWidth="2.5" strokeLinecap="round">
        <path d="M12 26 v10" />
      </g>
      <circle cx="10" cy="38" r="3.5" fill="#F28482" stroke="#563E79" strokeWidth="2.5" />
    </svg>
  )
}

export default function App() {
  const [tab, setTab] = useState<Tab>('pitch')
  const active = TABS.find((t) => t.id === tab)!

  return (
    <div className="min-h-dvh flex flex-col">
      {/* 顶部 */}
      <header className="px-4 pt-6 pb-4 sm:pt-8">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <div className="animate-floaty" style={{ ['--rot' as string]: '-4deg' }}>
            <ChoirMark />
          </div>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl">合唱小助手</h1>
            <p className="text-sm font-bold mt-0.5" style={{ opacity: 0.7 }}>
              <Music2 size={13} className="inline -mt-0.5" aria-hidden /> 每天练一点，歌声亮一点
            </p>
          </div>
        </div>
      </header>

      {/* 桌面端标签导航 */}
      <nav className="hidden sm:flex max-w-2xl mx-auto w-full px-4 gap-2 flex-wrap" aria-label="功能导航">
        {TABS.map((t) => {
          const Icon = t.icon
          const on = t.id === tab
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="btn-chunky !min-h-[48px] !py-2 !px-4 text-base"
              style={on ? { background: t.color, color: t.darkText ? 'var(--ink)' : '#fffdf9' } : undefined}
              aria-pressed={on}
            >
              <Icon size={18} /> {t.label}
            </button>
          )
        })}
      </nav>

      {/* 内容 */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 pb-28 sm:pb-10">
        <div className="flex items-center gap-2 mb-4">
          <span className="w-3.5 h-3.5 rounded-full border-2" style={{ background: active.color, borderColor: 'var(--ink)' }} aria-hidden />
          <h2 className="font-display text-2xl">{active.label}</h2>
        </div>
        {tab === 'pitch' && <PitchMatch />}
        {tab === 'key' && <KeyScale />}
        {tab === 'reading' && <Reading />}
        {tab === 'rhythm' && <Rhythm />}
        {tab === 'warmup' && <Warmup />}
        {tab === 'checkin' && <CheckIn />}
      </main>

      {/* 移动端底部导航 */}
      <nav
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2"
        style={{ background: 'var(--paper)', borderTop: '2.5px solid var(--ink)' }}
        aria-label="功能导航"
      >
        <div className="grid grid-cols-6 gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon
            const on = t.id === tab
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex flex-col items-center gap-0.5 py-1.5 rounded-2xl border-2 min-h-[52px] justify-center font-bold text-xs transition-transform active:scale-95"
                style={{
                  borderColor: on ? 'var(--ink)' : 'transparent',
                  background: on ? t.color : 'transparent',
                  color: on && !t.darkText ? '#fffdf9' : 'var(--ink)',
                }}
                aria-pressed={on}
              >
                <Icon size={20} />
                {t.short}
              </button>
            )
          })}
        </div>
      </nav>

      <footer className="hidden sm:block text-center text-xs pb-6" style={{ opacity: 0.55 }}>
        合唱小助手 · 给爱唱歌的小朋友
      </footer>
    </div>
  )
}
