import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KeyRound, Play, Square, ArrowUp, ArrowDown, Volume2, Star, RefreshCw, Flame } from 'lucide-react'
import { playTone, playCheer } from '@/lib/audio'
import { midiToFreq, KEYS, keyAccidentals, keyScale, type KeyInfo } from '@/lib/music'
import KeyStaff from '@/components/KeyStaff'

const NOTE_MS = 420
const KEY_GROUPS: Array<{ title: string; keys: KeyInfo[] }> = [
  { title: '没有升降号', keys: KEYS.filter((k) => k.kind === 'none') },
  { title: '升号调（♯）', keys: KEYS.filter((k) => k.kind === 'sharp') },
  { title: '降号调（♭）', keys: KEYS.filter((k) => k.kind === 'flat') },
]

/* ---------- 首调 ⇄ 固定调 闯关 ---------- */

type QuizMode = 'toFixed' | 'toMovable'

function Quiz({ keyInfo }: { keyInfo: KeyInfo }) {
  const scale = useMemo(() => keyScale(keyInfo).slice(0, 7), [keyInfo])
  const [mode, setMode] = useState<QuizMode>('toFixed')
  const [degree, setDegree] = useState(() => Math.floor(Math.random() * 7))
  const [options, setOptions] = useState<number[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState({ good: 0, total: 0, streak: 0 })

  const makeOptions = useCallback((d: number) => {
    const others = [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== d)
    // 随机 3 个干扰项 + 正确答案，打乱
    const picks = others.sort(() => Math.random() - 0.5).slice(0, 3)
    return [...picks, d].sort(() => Math.random() - 0.5)
  }, [])

  const newQuestion = useCallback((d?: number) => {
    const nd = d ?? Math.floor(Math.random() * 7)
    setDegree(nd)
    setOptions(makeOptions(nd))
    setPicked(null)
  }, [makeOptions])

  // 换调/换模式时重开一题
  useEffect(() => { newQuestion() }, [keyInfo, mode, newQuestion])
  useEffect(() => { setOptions((o) => (o.length ? o : makeOptions(degree))) }, [degree, makeOptions])

  const answer = (idx: number) => {
    if (picked !== null) return
    setPicked(idx)
    const right = idx === degree
    setScore((s) => ({
      good: s.good + (right ? 1 : 0),
      total: s.total + 1,
      streak: right ? s.streak + 1 : 0,
    }))
    if (right) playCheer()
  }

  const q = scale[degree]
  const isRight = picked === degree

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--lilac)' }}>
          <Star size={14} /> 第三步
        </span>
        <h3 className="font-display text-lg">首调固定调大挑战</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        在 {keyInfo.label}里练换算：首调唱名（do re mi）和固定调音名（C D E）互相翻译。
      </p>

      {/* 模式切换 */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button
          className="btn-chunky !min-h-[44px] !py-1.5 !px-4 text-sm"
          style={mode === 'toFixed' ? { background: 'var(--lilac)' } : undefined}
          onClick={() => setMode('toFixed')}
          aria-pressed={mode === 'toFixed'}
        >
          首调转固定调
        </button>
        <button
          className="btn-chunky !min-h-[44px] !py-1.5 !px-4 text-sm"
          style={mode === 'toMovable' ? { background: 'var(--lilac)' } : undefined}
          onClick={() => setMode('toMovable')}
          aria-pressed={mode === 'toMovable'}
        >
          固定调转首调
        </button>
        {score.total > 0 && (
          <span className="pill-tag" style={{ background: 'var(--sunny)' }}>
            <Flame size={13} /> {score.good}/{score.total} 答对{score.streak >= 3 ? `，连对 ${score.streak} 题！` : ''}
          </span>
        )}
      </div>

      {/* 题目 */}
      <div className="text-center mb-5">
        <div className="sticker-sm inline-block px-8 py-4" style={{ background: 'var(--lilac)' }}>
          <div className="text-xs font-bold mb-1" style={{ opacity: 0.7 }}>
            {mode === 'toFixed' ? `${keyInfo.label}（首调）的` : `${keyInfo.label}里的这个音（固定调）`}
          </div>
          <div className="font-display text-4xl">
            {mode === 'toFixed' ? q.solfege : q.name}
          </div>
          <div className="text-xs font-bold mt-1" style={{ opacity: 0.7 }}>
            {mode === 'toFixed' ? '是哪个音名？' : '用首调唱什么？'}
          </div>
        </div>
        <div className="mt-3">
          <button
            className="btn-chunky !min-h-[44px] !py-1.5 !px-4 text-sm"
            onClick={() => playTone(midiToFreq(q.midi), 1.1, { volume: 0.3 })}
          >
            <Volume2 size={16} /> 听一听这个音
          </button>
        </div>
      </div>

      {/* 选项 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {options.map((idx) => {
          const opt = scale[idx]
          const label = mode === 'toFixed' ? opt.name : opt.solfege
          let bg: string | undefined
          let color: string | undefined
          if (picked !== null) {
            if (idx === degree) { bg = 'var(--sage)'; color = '#fffdf9' }
            else if (idx === picked) { bg = 'var(--coral)' }
          }
          return (
            <button
              key={idx}
              className="btn-chunky !min-h-[52px] text-xl font-display"
              style={bg ? { background: bg, color } : undefined}
              onClick={() => answer(idx)}
              disabled={picked !== null}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* 反馈 */}
      <div className="min-h-[3rem] flex items-center justify-center text-center">
        {picked !== null && (
          <div className={isRight ? 'animate-star-pop' : ''}>
            {isRight ? (
              <span className="sticker-sm inline-block px-5 py-2 font-display text-lg" style={{ background: 'var(--sunny)' }} role="status">
                <Star size={18} className="inline -mt-1" fill="currentColor" /> 答对啦！
              </span>
            ) : (
              <span className="sticker-sm inline-block px-5 py-2 text-sm font-bold" style={{ background: 'var(--coral)' }} role="status">
                差一点点～正确答案是「{mode === 'toFixed' ? q.name : q.solfege}」，
                在{keyInfo.label}里 {q.solfege} = {q.name}
              </span>
            )}
            <div className="mt-3">
              <button className="btn-chunky is-primary !min-h-[44px] !py-1.5 !px-5 text-sm" onClick={() => newQuestion()}>
                <RefreshCw size={15} /> 下一题
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- 主板块 ---------- */

export default function KeyScale() {
  const [key, setKey] = useState<KeyInfo>(KEYS[0])
  const [view, setView] = useState<'movable' | 'fixed'>('movable') // 首调/固定调视角
  const [playing, setPlaying] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const timersRef = useRef<number[]>([])

  const clear = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }, [])
  useEffect(() => clear, [clear])

  const scale = keyScale(key)
  const accidentals = keyAccidentals(key)

  const stop = () => { clear(); setPlaying(false); setActiveIdx(-1) }

  const hearOne = (midi: number, idx: number) => {
    if (playing) return
    setActiveIdx(idx)
    playTone(midiToFreq(midi), 0.9, { volume: 0.3 })
    timersRef.current.push(window.setTimeout(() => setActiveIdx(-1), 900))
  }

  const playScale = () => {
    clear()
    setPlaying(true)
    const seq = [...scale.map((s) => s.midi), ...scale.slice(0, -1).reverse().map((s) => s.midi)]
    const idxSeq = [...scale.map((_, i) => i), ...scale.slice(0, -1).map((_, i) => scale.length - 2 - i)]
    seq.forEach((midi, i) => {
      timersRef.current.push(window.setTimeout(() => {
        setActiveIdx(idxSeq[i])
        playTone(midiToFreq(midi), NOTE_MS / 1000 * 0.9, { volume: 0.28 })
      }, i * NOTE_MS))
    })
    timersRef.current.push(window.setTimeout(() => {
      setPlaying(false)
      setActiveIdx(-1)
      playCheer()
    }, seq.length * NOTE_MS + 200))
  }

  const kindText = key.kind === 'none'
    ? '没有升降号，是最友好的调！'
    : `${key.count} 个${key.kind === 'sharp' ? '升' : '降'}号：${accidentals.join('、')} 要一直${key.kind === 'sharp' ? '升' : '降'}`

  return (
    <div className="space-y-6">
      {/* 选调号 */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--lilac)' }}>
            <KeyRound size={14} /> 第一步
          </span>
          <h3 className="font-display text-lg">选一个调号</h3>
        </div>
        <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
          15 个大调全在这里。每首合唱谱的开头都写着调号，它告诉我们：这首歌里哪些音要一直升（♯）或一直降（♭）。
        </p>
        <div className="space-y-3 mb-4">
          {KEY_GROUPS.map((g) => (
            <div key={g.title}>
              <p className="text-xs font-bold mb-1.5" style={{ opacity: 0.6 }}>{g.title}</p>
              <div className="flex flex-wrap gap-2">
                {g.keys.map((k) => {
                  const on = k.id === key.id
                  return (
                    <button
                      key={k.id}
                      className="btn-chunky !min-h-[44px] !py-1.5 !px-4"
                      style={on ? { background: 'var(--lilac)' } : undefined}
                      onClick={() => { setKey(k); stop() }}
                      aria-pressed={on}
                    >
                      {k.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="sticker-sm inline-flex items-center gap-2 px-4 py-2 font-bold text-sm" style={{ background: 'var(--lilac)' }}>
          <KeyRound size={16} /> {key.label}：{kindText}
        </div>
      </div>

      {/* 调号的样子（五线谱） */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--lilac)' }}>
            <KeyRound size={14} /> 看一看
          </span>
          <h3 className="font-display text-lg">{key.label}在谱子上长这样</h3>
        </div>
        <p className="text-sm mb-3" style={{ opacity: 0.7 }}>
          调号写在每行五线谱的最前面，{key.kind === 'none' ? 'C 大调什么记号都没有。' : `按照固定顺序排成一排。`}
        </p>
        <div className="sticker-sm p-3 inline-block" style={{ background: '#fffdf9' }}>
          <KeyStaff keyInfo={key} />
        </div>
        {key.count >= 5 && (
          <p className="text-xs mt-2" style={{ opacity: 0.6 }}>
            这么多记号很少见，但合唱团的大哥哥大姐姐也会遇到，认识一下不吃亏！
          </p>
        )}
      </div>

      {/* 音阶小楼梯 */}
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--lilac)' }}>
            <ArrowUp size={14} /> 第二步
          </span>
          <h3 className="font-display text-lg">{key.label}的音阶小楼梯</h3>
        </div>
        <p className="text-sm mb-3" style={{ opacity: 0.7 }}>
          在{key.label}里，do 住在 {scale[0].name} 上。点台阶听单个音，或让小楼梯自己爬一遍。
        </p>

        {/* 首调/固定调视角 */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            className="btn-chunky !min-h-[44px] !py-1 !px-4 text-sm"
            style={view === 'movable' ? { background: 'var(--lilac)' } : undefined}
            onClick={() => setView('movable')}
            aria-pressed={view === 'movable'}
          >
            首调视角（do re mi）
          </button>
          <button
            className="btn-chunky !min-h-[44px] !py-1 !px-4 text-sm"
            style={view === 'fixed' ? { background: 'var(--lilac)' } : undefined}
            onClick={() => setView('fixed')}
            aria-pressed={view === 'fixed'}
          >
            固定调视角（音名）
          </button>
        </div>

        {/* 楼梯 */}
        <div className="flex items-end gap-1.5 sm:gap-2 h-56 mb-2" role="group" aria-label="音阶台阶">
          {scale.map((n, i) => {
            const active = i === activeIdx
            const h = 22 + i * 10.5
            // 高音 do 用头顶小圆点表示（纯 CSS 圆点，不依赖特殊字符）
            const solLabel = (
              <span className="relative inline-block">
                {n.solfege}
                {i === 7 && (
                  <span
                    aria-hidden
                    className="absolute left-1/2 -translate-x-1/2 -top-[5px] block w-[4px] h-[4px] rounded-full"
                    style={{ background: 'currentColor' }}
                  />
                )}
              </span>
            )
            const big = view === 'movable' ? solLabel : n.name
            const small = view === 'movable' ? n.name : solLabel
            return (
              <button
                key={i}
                onClick={() => hearOne(n.midi, i)}
                className="flex-1 rounded-t-2xl border-[2.5px] flex flex-col items-center justify-start pt-2 transition-all duration-150 min-h-[48px]"
                style={{
                  height: `${h}%`,
                  borderColor: 'var(--ink)',
                  background: active ? 'var(--sunny)' : n.accidental ? 'var(--lilac)' : '#fffdf9',
                  transform: active ? 'translateY(-8px) scale(1.04)' : 'none',
                  boxShadow: active ? '3px 4px 0 rgba(86,62,121,0.9)' : '2px 3px 0 rgba(86,62,121,0.55)',
                  cursor: 'pointer',
                }}
                aria-label={`${n.solfege}（${n.name}）`}
              >
                <span className="font-display text-base sm:text-xl leading-none">{big}</span>
                <span className="text-[10px] font-bold mt-1" style={{ opacity: 0.65 }}>{small}</span>
                {n.accidental && (
                  <span className="text-[10px] font-bold mt-0.5 px-1.5 rounded-full border" style={{ borderColor: 'var(--ink)', background: '#fffdf9' }}>
                    {n.name.includes('♯') ? '♯' : '♭'}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="text-xs mb-4" style={{ opacity: 0.6 }}>
          紫色台阶 = 这个调里要{key.kind === 'flat' ? '降' : '升'}的音{key.kind === 'none' ? '（C 大调没有哦）' : ''}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!playing ? (
            <button className="btn-chunky is-primary" onClick={playScale}>
              <Play size={18} /> <ArrowUp size={16} /><ArrowDown size={16} /> 爬上去再滑下来
            </button>
          ) : (
            <button className="btn-chunky" style={{ background: 'var(--coral)' }} onClick={stop}>
              <Square size={16} fill="currentColor" /> 停下来
            </button>
          )}
        </div>
      </div>

      {/* 首调固定调闯关 */}
      <Quiz keyInfo={key} />

      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--lilac)' }}>
        <strong>调号小知识：</strong>首调是「会搬家的 do」——在什么调，do 就住在哪个音上；固定调里每个音名永远唱自己的唱名（C 永远唱 do）。
        合唱团排练多用首调哼唱，看五线谱找音则用固定调，两个都要练！
      </div>
    </div>
  )
}
