import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Ear, Mic, MicOff, Play, Star, Volume2 } from 'lucide-react'
import { createPitchDetector, type PitchDetector } from '@/lib/pitch'
import { playTone, playCheer, type ToneHandle } from '@/lib/audio'
import { freqToNote, midiInfo, midiToFreq, KIDS_RANGE } from '@/lib/music'

type Stage = 'idle' | 'listen' | 'sing' | 'success'

const HOLD_MS = 1800 // 稳住 1.8 秒算成功
const TOLERANCE = 25 // ±25 音分（对小朋友友好）

export default function PitchMatch() {
  const [target, setTarget] = useState(60) // 默认 C4 do
  const [micOn, setMicOn] = useState(false)
  const [micErr, setMicErr] = useState('')
  const [cents, setCents] = useState<number | null>(null)
  const [heardNote, setHeardNote] = useState<number | null>(null)
  const [level, setLevel] = useState(0)
  const [stage, setStage] = useState<Stage>('idle')
  const [score, setScore] = useState(0)
  const [playingDemo, setPlayingDemo] = useState(false)

  const detectorRef = useRef<PitchDetector | null>(null)
  const rafRef = useRef(0)
  const toneRef = useRef<ToneHandle | null>(null)
  const holdStartRef = useRef<number | null>(null)
  const stageRef = useRef<Stage>('idle')
  stageRef.current = stage

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    detectorRef.current?.stop()
    detectorRef.current = null
    setMicOn(false)
    setCents(null)
    setHeardNote(null)
    setLevel(0)
    holdStartRef.current = null
  }, [])

  useEffect(() => () => {
    stopMic()
    toneRef.current?.stop()
  }, [stopMic])

  const startMic = async () => {
    setMicErr('')
    const det = await createPitchDetector((m) => setMicErr(m))
    if (!det) return
    detectorRef.current = det
    setMicOn(true)

    const loop = () => {
      const f = det.freq()
      setLevel(det.level())
      if (f) {
        const { midi, cents: c } = freqToNote(f)
        setHeardNote(midi)
        setCents(c)
        // 挑战判定：听到的音与目标音相同（允许八度）且偏差小
        if (stageRef.current === 'sing') {
          const sameClass = ((midi % 12) - (target % 12) + 12) % 12 === 0
          if (sameClass && Math.abs(c) <= TOLERANCE) {
            if (holdStartRef.current === null) holdStartRef.current = performance.now()
            if (performance.now() - holdStartRef.current >= HOLD_MS) {
              setStage('success')
              setScore((s) => s + 1)
              playCheer()
              holdStartRef.current = null
            }
          } else {
            holdStartRef.current = null
          }
        }
      } else {
        setCents(null)
        holdStartRef.current = null
      }
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
  }

  const demo = (midi: number) => {
    toneRef.current?.stop()
    setPlayingDemo(true)
    toneRef.current = playTone(midiToFreq(midi), 1.4)
    window.setTimeout(() => setPlayingDemo(false), 1400)
  }

  const startChallenge = () => {
    setStage('listen')
    demo(target)
    window.setTimeout(() => {
      setStage((s) => (s === 'listen' ? 'sing' : s))
    }, 1700)
  }

  const t = midiInfo(target)
  const heard = heardNote !== null ? midiInfo(heardNote) : null
  // 指针位置：-50..+50 -> 0..100%；无信号时停靠左侧避免"居中=准"的误导
  const needlePct = cents === null ? 2 : Math.max(2, Math.min(98, 50 + cents))

  return (
    <div className="space-y-6">
      {/* 选一个音 */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--salmon)', color: '#fffdf9' }}>
            <Ear size={14} /> 第一步
          </span>
          <h3 className="font-display text-lg">选一个音</h3>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--ink)', opacity: 0.7 }}>
          这些都是合唱团小朋友常唱的音，点一点就能选它当目标。
        </p>
        <div className="space-y-3">
          {[
            { label: '低音区（C4 起）', notes: KIDS_RANGE.slice(0, 12) },
            { label: '高音区（C5 起）', notes: KIDS_RANGE.slice(12, 24) },
          ].map((group) => (
            <div key={group.label}>
              <p className="text-xs font-bold mb-1.5" style={{ opacity: 0.6 }}>{group.label}</p>
              <div className="grid grid-cols-6 md:grid-cols-12 gap-1.5">
                {group.notes.map((m) => {
                  const info = midiInfo(m)
                  const active = m === target
                  const isAcc = info.name.includes('♯')
                  return (
                    <button
                      key={m}
                      onClick={() => { setTarget(m); setStage('idle'); holdStartRef.current = null }}
                      className="btn-chunky !min-h-[48px] !py-1 !px-1 !rounded-2xl text-sm"
                      style={active
                        ? { background: 'var(--salmon)', color: '#fffdf9' }
                        : isAcc ? { background: 'var(--coral)' } : undefined}
                      aria-pressed={active}
                    >
                      <span className="flex flex-col items-center leading-tight">
                        <span>{info.solfege}</span>
                        <span className="text-[9px] opacity-70">{info.name}{info.octave}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs mt-2" style={{ opacity: 0.6 }}>按半音顺序从低到高排列，粉色底的是升降音。</p>
      </div>

      {/* 听听看 + 唱唱看 */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="pill-tag" style={{ background: 'var(--salmon)', color: '#fffdf9' }}>
            <Volume2 size={14} /> 第二步
          </span>
          <h3 className="font-display text-lg">听一听，跟着唱</h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-5">
          <button className="btn-chunky is-primary" onClick={() => demo(target)} disabled={playingDemo}>
            <Play size={18} /> 听示范音
          </button>
          {!micOn ? (
            <button className="btn-chunky" onClick={startMic}>
              <Mic size={18} /> 打开麦克风
            </button>
          ) : (
            <button className="btn-chunky" onClick={stopMic} style={{ background: 'var(--coral)' }}>
              <MicOff size={18} /> 关麦克风
            </button>
          )}
          <button
            className="btn-chunky"
            style={{ background: 'var(--sunny)' }}
            onClick={startChallenge}
            disabled={!micOn || stage === 'listen'}
          >
            <Star size={18} /> 开始挑战
          </button>
          {score > 0 && (
            <span className="pill-tag" style={{ background: 'var(--sunny)' }}>
              <Star size={13} fill="currentColor" /> 已唱准 {score} 次
            </span>
          )}
        </div>

        {micErr && (
          <div className="sticker-sm p-3 mb-4 text-sm font-bold" style={{ background: 'var(--coral)' }} role="alert">
            {micErr}
          </div>
        )}

        {/* 目标音大卡片 */}
        <div className="flex items-center justify-center gap-6 mb-4">
          <div
            className="sticker-sm px-6 py-3 text-center animate-floaty"
            style={{ background: 'var(--salmon)', color: '#fffdf9', ['--rot' as string]: '-2deg' }}
          >
            <div className="text-xs font-bold opacity-80">目标音</div>
            <div className="font-display text-3xl">{t.solfege}</div>
            <div className="text-xs opacity-80">{t.name}{t.octave}</div>
          </div>
          <div aria-hidden><ArrowRight size={26} strokeWidth={2.6} /></div>
          <div className="sticker-sm px-6 py-3 text-center" style={{ ['--rot' as string]: '2deg' }}>
            <div className="text-xs font-bold" style={{ opacity: 0.6 }}>你唱的是</div>
            <div className="font-display text-3xl">{heard ? heard.solfege : '？'}</div>
            <div className="text-xs" style={{ opacity: 0.6 }}>{heard ? `${heard.name}${heard.octave}` : '唱给我听'}</div>
          </div>
        </div>

        {/* 音准指针表 */}
        <div className="relative h-20 select-none" role="img" aria-label={cents === null ? '还没有听到声音' : `偏差 ${cents} 音分`}>
          {/* 色带 */}
          <div className="absolute inset-x-0 top-6 h-8 rounded-full overflow-hidden border-2" style={{ borderColor: 'var(--ink)' }}>
            <div className="absolute inset-y-0 left-0 w-[35%]" style={{ background: 'var(--coral)' }} />
            <div className="absolute inset-y-0 left-[35%] w-[30%]" style={{ background: 'var(--sage)' }} />
            <div className="absolute inset-y-0 right-0 w-[35%]" style={{ background: 'var(--coral)' }} />
          </div>
          {/* 中线 */}
          <div className="absolute top-4 bottom-4 left-1/2 w-1 -translate-x-1/2 rounded" style={{ background: 'var(--ink)' }} />
          {/* 指针 */}
          <div
            className="needle-motion absolute top-0 h-20 w-1.5 -translate-x-1/2"
            style={{
              left: `${needlePct}%`,
              background: cents === null ? 'rgba(86,62,121,0.25)' : 'var(--ink)',
              borderRadius: 4,
            }}
          >
            <div
              className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2"
              style={{ background: cents === null ? 'rgba(86,62,121,0.25)' : 'var(--sunny)', borderColor: 'var(--ink)' }}
            />
          </div>
          <div className="absolute -bottom-1 left-0 text-xs font-bold" style={{ opacity: 0.6 }}>偏低</div>
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-xs font-bold" style={{ opacity: 0.6 }}>准！</div>
          <div className="absolute -bottom-1 right-0 text-xs font-bold" style={{ opacity: 0.6 }}>偏高</div>
        </div>

        {/* 状态提示 */}
        <div className="mt-4 text-center min-h-[3rem] flex items-center justify-center">
          {stage === 'success' ? (
            <div className="animate-star-pop sticker-sm px-6 py-2 font-display text-xl inline-flex items-center gap-2" style={{ background: 'var(--sunny)' }}>
              <Star size={22} fill="currentColor" /> 唱准啦，太棒了！
            </div>
          ) : stage === 'listen' ? (
            <p className="font-display text-lg">先仔细听——这个音高高的还是低低的？</p>
          ) : stage === 'sing' ? (
            <p className="font-display text-lg">轮到你啦，对着麦克风唱「{t.solfege}」，稳住 {HOLD_MS / 1000} 秒！</p>
          ) : micOn ? (
            <p className="text-sm" style={{ opacity: 0.75 }}>
              {cents === null
                ? level > 0.05 ? '听到声音啦，唱一个长长的音试试……' : '好安静呀，唱出声音我就能听见。'
                : Math.abs(cents) <= TOLERANCE
                  ? '很准！保持住～'
                  : cents < 0
                    ? '稍微低了一点点，往上够一够！'
                    : '稍微高了一点点，轻轻落回来！'}
            </p>
          ) : (
            <p className="text-sm" style={{ opacity: 0.75 }}>
              先点「打开麦克风」，再点「开始挑战」，电脑会先放示范音，然后轮到你唱。
            </p>
          )}
        </div>

        {/* 音量条 */}
        {micOn && (
          <div className="mt-2 h-3 rounded-full border-2 overflow-hidden" style={{ borderColor: 'var(--ink)', background: '#fffdf9' }} aria-hidden>
            <div className="h-full transition-[width] duration-100" style={{ width: `${Math.round(level * 100)}%`, background: 'var(--sage)' }} />
          </div>
        )}
      </div>

      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--coral)' }}>
        <strong>小秘诀：</strong>唱之前先深呼吸，想象声音像小鸽子一样从你头顶飞出去，直直地飞向目标音。
        {stage === 'idle' && <span className="block mt-1">没有麦克风也可以用「听示范音」做听音练习哦。</span>}
      </div>
    </div>
  )
}
