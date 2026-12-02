import { useState } from 'react'
import { AudioLines, Hand, Timer, CalendarCheck } from 'lucide-react'
import Tuner from './sections/Tuner'
import Fingering from './sections/Fingering'
import MetronomeSection from './sections/Metronome'
import Practice from './sections/Practice'

type TabId = 'tuner' | 'fingering' | 'metronome' | 'practice'

const TABS: { id: TabId; label: string; icon: typeof AudioLines; color: string; deep: string }[] = [
  { id: 'tuner', label: '调音', icon: AudioLines, color: 'var(--tool-tuner)', deep: 'var(--tool-tuner-deep)' },
  { id: 'fingering', label: '指法', icon: Hand, color: 'var(--tool-finger)', deep: 'var(--tool-finger-deep)' },
  { id: 'metronome', label: '节拍器', icon: Timer, color: 'var(--tool-metro)', deep: 'var(--tool-metro-deep)' },
  { id: 'practice', label: '打卡', icon: CalendarCheck, color: 'var(--tool-practice)', deep: 'var(--tool-practice-deep)' },
]

const TAB_TITLES: Record<TabId, { title: string; sub: string }> = {
  tuner: { title: '小耳朵调音台', sub: '把琴弦调准，再练一练音准' },
  fingering: { title: '指法把位图', sub: '点一点，看看手指按哪里' },
  metronome: { title: '哒哒节拍器', sub: '跟着节拍，稳稳地拉' },
  practice: { title: '练琴打卡', sub: '每天练一点，进步看得见' },
}

// 二胡小图标
function ErhuIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <g stroke="hsl(var(--foreground))" strokeWidth="2.5" strokeLinecap="round" fill="none">
        {/* 琴杆 */}
        <line x1="40" y1="6" x2="30" y2="44" />
        {/* 弦轴 */}
        <line x1="36" y1="12" x2="48" y2="12" />
        <line x1="34" y1="20" x2="46" y2="20" />
        <circle cx="50" cy="12" r="2.6" fill="hsl(var(--accent))" />
        <circle cx="48" cy="20" r="2.6" fill="hsl(var(--accent))" />
        {/* 琴弦 */}
        <line x1="41" y1="9" x2="33" y2="42" strokeWidth="1.2" opacity="0.7" />
        {/* 琴筒（六角形） */}
        <path d="M20 44 L30 38 L44 42 L46 54 L36 60 L22 56 Z" fill="hsl(var(--tool-metro))" />
        {/* 琴皮 */}
        <circle cx="33" cy="49" r="5.5" fill="hsl(var(--card))" />
        {/* 弓 */}
        <line x1="8" y1="50" x2="58" y2="46" strokeWidth="2" />
      </g>
    </svg>
  )
}

export default function App() {
  const [tab, setTab] = useState<TabId>('tuner')
  const current = TABS.find((t) => t.id === tab)!

  return (
    <div className="min-h-dvh flex flex-col">
      {/* 页头 */}
      <header className="pt-6 pb-4 px-4 sm:pt-10">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <div className="floaty sticker bg-card p-2 shrink-0" style={{ ['--tilt' as string]: '-3deg', borderRadius: '1.5rem' }}>
            <ErhuIcon />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-3xl sm:text-4xl leading-tight">二胡小助手</h1>
            <p className="text-muted-foreground text-sm sm:text-base">小朋友的二胡练功房</p>
          </div>
        </div>
      </header>

      {/* 桌面端导航 */}
      <nav className="hidden md:flex justify-center gap-3 px-4 pb-2" aria-label="主要功能">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`pill-btn text-base ${tab === t.id ? 'text-white' : 'bg-card'}`}
            style={tab === t.id ? { background: `linear-gradient(135deg, hsl(${t.color}), hsl(${t.deep}))` } : undefined}
          >
            <t.icon className="w-5 h-5" aria-hidden />
            {t.label}
          </button>
        ))}
      </nav>

      {/* 内容 */}
      <main className="flex-1 px-4 py-6 pb-28 md:pb-12 w-full">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-6">
            <h2 className="font-display text-2xl sm:text-3xl">{TAB_TITLES[tab].title}</h2>
            <p className="text-muted-foreground mt-1">{TAB_TITLES[tab].sub}</p>
            <div
              className="mx-auto mt-3 h-1.5 w-16 rounded-full"
              style={{ background: `linear-gradient(90deg, hsl(${current.color}), hsl(${current.deep}))` }}
            />
          </div>
          {tab === 'tuner' && <Tuner />}
          {tab === 'fingering' && <Fingering />}
          {tab === 'metronome' && <MetronomeSection />}
          {tab === 'practice' && <Practice />}
        </div>
      </main>

      {/* 移动端底部导航 */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t-2 border-foreground"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="主要功能"
      >
        <div className="grid grid-cols-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className="flex flex-col items-center gap-0.5 py-2.5 min-h-[56px] transition-colors duration-150"
              style={{ color: tab === t.id ? `hsl(${t.deep})` : 'hsl(var(--muted-foreground))' }}
            >
              <t.icon className="w-6 h-6" aria-hidden strokeWidth={tab === t.id ? 2.6 : 2} />
              <span className={`text-xs ${tab === t.id ? 'font-bold' : ''}`}>{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
