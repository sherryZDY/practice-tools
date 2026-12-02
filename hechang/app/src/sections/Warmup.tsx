import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Square, Wind, Music4, TrainFront } from 'lucide-react'
import { playTone, playCheer } from '@/lib/audio'
import { midiInfo, midiToFreq } from '@/lib/music'

/* ---------- 小气球呼吸法 ---------- */

type BreathPhase = 'ready' | 'inhale' | 'hold' | 'exhale' | 'done'
const PHASE_TEXT: Record<BreathPhase, string> = {
  ready: '准备好了吗？双脚站稳，肩膀放松。',
  inhale: '鼻子吸气——闻花香',
  hold: '屏住——把花香存在肚子里',
  exhale: '嘴巴呼气——嘶——吹蜡烛',
  done: '完成！小肚子肌肉好棒！',
}
const PHASE_MS: Record<Exclude<BreathPhase, 'ready' | 'done'>, number> = { inhale: 4000, hold: 2000, exhale: 6000 }
const TOTAL_ROUNDS = 4

function BreathBalloon() {
  const [phase, setPhase] = useState<BreathPhase>('ready')
  const [round, setRound] = useState(0)
  const timersRef = useRef<number[]>([])

  const clear = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }
  useEffect(() => clear, [])

  const runRound = (r: number) => {
    if (r > TOTAL_ROUNDS) {
      setPhase('done')
      playCheer()
      return
    }
    setRound(r)
    setPhase('inhale')
    timersRef.current.push(window.setTimeout(() => {
      setPhase('hold')
      timersRef.current.push(window.setTimeout(() => {
        setPhase('exhale')
        timersRef.current.push(window.setTimeout(() => runRound(r + 1), PHASE_MS.exhale))
      }, PHASE_MS.hold))
    }, PHASE_MS.inhale))
  }

  const start = () => { clear(); runRound(1) }
  const stop = () => { clear(); setPhase('ready'); setRound(0) }

  const scale = phase === 'inhale' || phase === 'hold' ? 1 : 0.5
  const dur = phase === 'inhale' ? PHASE_MS.inhale : phase === 'exhale' ? PHASE_MS.exhale : 300

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sage)', color: '#fffdf9' }}>
          <Wind size={14} /> 热身一
        </span>
        <h3 className="font-display text-lg">小气球呼吸法</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        唱歌的气从肚子里来。跟着气球做 {TOTAL_ROUNDS} 轮深呼吸，唱长音就不怕没气啦。
      </p>

      <div className="flex flex-col items-center py-4">
        <div className="relative h-44 flex items-end justify-center" aria-hidden>
          {/* 气球 */}
          <div
            className="rounded-full border-[2.5px]"
            style={{
              width: 110, height: 132,
              borderColor: 'var(--ink)',
              background: 'radial-gradient(circle at 35% 30%, #fff 0%, var(--sage) 45%)',
              transform: `scale(${scale})`,
              transition: `transform ${dur}ms ease-in-out`,
              transformOrigin: 'bottom center',
              boxShadow: '4px 5px 0 rgba(86,62,121,0.9)',
            }}
          />
          {/* 绳子 */}
          <div className="absolute bottom-0 w-0.5 h-8" style={{ background: 'var(--ink)' }} />
        </div>
        <p className="font-display text-xl mt-5 min-h-[2rem]" role="status">{PHASE_TEXT[phase]}</p>
        {phase !== 'ready' && phase !== 'done' && (
          <p className="text-sm font-bold" style={{ opacity: 0.7 }}>第 {round} / {TOTAL_ROUNDS} 轮</p>
        )}
        <div className="mt-3">
          {phase === 'ready' || phase === 'done' ? (
            <button className="btn-chunky is-primary" onClick={start}>
              <Play size={18} /> {phase === 'done' ? '再来一组' : '开始呼吸'}
            </button>
          ) : (
            <button className="btn-chunky" style={{ background: 'var(--coral)' }} onClick={stop}>
              <Square size={16} fill="currentColor" /> 停一下
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- 开声小火车 ---------- */

// do-mi-sol-mi-do（1-3-5-3-1）开声练习
const PATTERN = [0, 4, 7, 4, 0]
const SYLLABLES = [
  { id: 'hum', label: '小蜜蜂哼鸣', symbol: '嗯——', desc: '闭上嘴巴哼，感觉鼻子痒痒的' },
  { id: 'ma', label: '小喇叭 mama', symbol: 'ma', desc: '张开嘴，像咬大苹果' },
  { id: 'mi', label: '小猫咪 mimi', symbol: 'mi', desc: '轻轻高高的，像小猫叫' },
] as const
const START_KEYS = [60, 61, 62, 63, 64, 65] // C4 起步，每轮升半音
const NOTE_MS = 460

function VocalTrain() {
  const [syllable, setSyllable] = useState<(typeof SYLLABLES)[number]['id']>('hum')
  const [playing, setPlaying] = useState(false)
  const [roundIdx, setRoundIdx] = useState(-1)
  const [noteIdx, setNoteIdx] = useState(-1)
  const timersRef = useRef<number[]>([])

  const clear = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }, [])
  useEffect(() => clear, [clear])

  const stop = () => {
    clear()
    setPlaying(false)
    setRoundIdx(-1)
    setNoteIdx(-1)
  }

  const play = () => {
    clear()
    setPlaying(true)
    const seq: Array<{ midi: number; round: number; idx: number }> = []
    START_KEYS.forEach((start, r) => PATTERN.forEach((step, i) => seq.push({ midi: start + step, round: r, idx: i })))
    seq.forEach((n, i) => {
      timersRef.current.push(window.setTimeout(() => {
        setRoundIdx(n.round)
        setNoteIdx(n.idx)
        playTone(midiToFreq(n.midi), NOTE_MS / 1000 * 0.92, { volume: 0.26 })
      }, i * NOTE_MS))
    })
    timersRef.current.push(window.setTimeout(() => {
      setPlaying(false)
      setNoteIdx(-1)
      playCheer()
    }, seq.length * NOTE_MS + 200))
  }

  const cur = roundIdx >= 0 && noteIdx >= 0 ? midiInfo(START_KEYS[roundIdx] + PATTERN[noteIdx]) : null
  const syl = SYLLABLES.find((s) => s.id === syllable)!

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sage)', color: '#fffdf9' }}>
          <Music4 size={14} /> 热身二
        </span>
        <h3 className="font-display text-lg">开声小火车</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        小火车「do—mi—sol—mi—do」一站一站往上爬，跟着它唱 {syl.symbol}，爬完嗓子就热好啦。
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {SYLLABLES.map((s) => (
          <button
            key={s.id}
            className="btn-chunky !min-h-[44px] !py-1.5 !px-4 text-sm"
            style={syllable === s.id ? { background: 'var(--sage)', color: '#fffdf9' } : undefined}
            onClick={() => setSyllable(s.id)}
            disabled={playing}
            aria-pressed={syllable === s.id}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className="text-xs mb-4" style={{ opacity: 0.6 }}>{syl.desc}</p>

      {/* 音阶台阶 */}
      <div className="relative mb-5 px-2" aria-hidden>
        <div className="flex items-end justify-between gap-1 h-40">
          {PATTERN.map((step, i) => {
            const h = 34 + step * 9
            const active = i === noteIdx
            return (
              <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                <div
                  className="w-full max-w-[64px] rounded-t-2xl border-2 flex items-start justify-center pt-1.5 transition-all duration-150"
                  style={{
                    height: `${h}%`,
                    borderColor: 'var(--ink)',
                    background: active ? 'var(--sunny)' : 'var(--coral)',
                    transform: active ? 'translateY(-8px) scale(1.05)' : 'none',
                    boxShadow: active ? '3px 4px 0 rgba(86,62,121,0.9)' : 'none',
                  }}
                >
                  <span className="font-display text-lg">{midiInfo(60 + step).solfege}</span>
                </div>
              </div>
            )
          })}
        </div>
        {/* 小火车 */}
        <div className="mt-1 flex items-center justify-center gap-1.5 font-display text-sm transition-all duration-300" style={{ opacity: playing ? 1 : 0.5 }}>
          <TrainFront size={16} />
          {playing ? `第 ${roundIdx + 1} 站 · 现在唱 ${cur?.solfege ?? ''}（${syl.symbol}）` : '小火车在站台等你'}
        </div>
      </div>

      <div className="text-center">
        {!playing ? (
          <button className="btn-chunky is-primary" onClick={play}>
            <Play size={18} /> 发车！跟着唱
          </button>
        ) : (
          <button className="btn-chunky" style={{ background: 'var(--coral)' }} onClick={stop}>
            <Square size={16} fill="currentColor" /> 停车
          </button>
        )}
      </div>
    </div>
  )
}

export default function Warmup() {
  return (
    <div className="space-y-6">
      <BreathBalloon />
      <VocalTrain />
      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--coral)' }}>
        <strong>老师叮嘱：</strong>练声就像运动前热身，每天 5 分钟，嗓子舒服又亮堂。觉得有点累就停下来喝口水，千万不要喊哦。
      </div>
    </div>
  )
}
