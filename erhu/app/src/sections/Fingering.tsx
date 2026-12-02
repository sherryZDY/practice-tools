import { useMemo, useRef, useState } from 'react'
import { Play, Music2 } from 'lucide-react'
import { KEYS, firstPosition, playErhuTone, type FingerNote } from '@/lib/erhu'

const STRING_TOP = 70
const VIEW_RATIO = 0.46 // 视图覆盖的弦长比例
const VIEW_LEN = 470

function yOf(ratio: number) {
  return STRING_TOP + (ratio / VIEW_RATIO) * VIEW_LEN
}

function JianpuLabel({ note, x, y, active }: { note: FingerNote; x: number; y: number; active: boolean }) {
  return (
    <g style={{ transition: 'opacity 0.15s' }}>
      {note.octave > 0 && <circle cx={x} cy={y - 20} r="2.4" fill={active ? '#fff' : 'currentColor'} />}
      <text x={x} y={y + 6} textAnchor="middle" fontSize="19" fontWeight="700" fill={active ? '#fff' : 'currentColor'}>
        {note.degree}
      </text>
    </g>
  )
}

export default function Fingering() {
  const [keyId, setKeyId] = useState('D')
  const [sel, setSel] = useState<{ string: 'inner' | 'outer'; idx: number } | null>(null)
  const [playingScale, setPlayingScale] = useState(false)
  const scaleTimerRef = useRef<number[]>([])

  const key = KEYS.find((k) => k.id === keyId) ?? KEYS[0]
  const pos = useMemo(() => firstPosition(key), [key])

  const selected: FingerNote | null = sel ? pos[sel.string][sel.idx] : null

  const stopScale = () => {
    scaleTimerRef.current.forEach((t) => window.clearTimeout(t))
    scaleTimerRef.current = []
    setPlayingScale(false)
  }

  const playScale = () => {
    stopScale()
    setPlayingScale(true)
    const seq: { string: 'inner' | 'outer'; idx: number; note: FingerNote }[] = [
      ...pos.inner.map((note, idx) => ({ string: 'inner' as const, idx, note })),
      ...pos.outer.slice(1).map((note, idx) => ({ string: 'outer' as const, idx: idx + 1, note })),
    ]
    seq.forEach((s, i) => {
      const t = window.setTimeout(() => {
        setSel({ string: s.string, idx: s.idx })
        playErhuTone(s.note.freq, 0.55)
        if (i === seq.length - 1) setPlayingScale(false)
      }, i * 620)
      scaleTimerRef.current.push(t)
    })
  }

  const pick = (string: 'inner' | 'outer', idx: number) => {
    stopScale()
    setSel({ string, idx })
    playErhuTone(pos[string][idx].freq, 1.0)
  }

  const innerX = 116
  const outerX = 224
  const stringBottom = yOf(0.42)

  // 半音关系提示（相邻手指并拢），放在两条弦中间
  const halfMarks = (notes: FingerNote[], x: number) =>
    notes.map((n, i) =>
      n.halfStepAbove ? (
        <text key={`h${i}`} x={x + (x === innerX ? 30 : -30)} y={yOf(n.ratio) - 8} fontSize="12" fill="hsl(var(--tool-metro-deep))" textAnchor="middle">
          并拢
        </text>
      ) : null,
    )

  return (
    <div className="space-y-6">
      {/* 调式选择 */}
      <div className="flex flex-wrap gap-2 justify-center" role="tablist" aria-label="选择调式">
        {KEYS.map((k) => (
          <button
            key={k.id}
            role="tab"
            aria-selected={k.id === keyId}
            onClick={() => { stopScale(); setKeyId(k.id); setSel(null) }}
            className={`rounded-full border-2 px-4 py-2 min-h-[44px] font-display transition-all duration-150 ${
              k.id === keyId
                ? 'text-white border-foreground'
                : 'bg-card border-foreground/60 hover:border-foreground'
            }`}
            style={k.id === keyId ? { background: 'linear-gradient(135deg, hsl(var(--tool-finger)), hsl(var(--tool-finger-deep)))' } : undefined}
          >
            {k.name}
            <span className={`block text-xs leading-tight ${k.id === keyId ? 'opacity-85' : 'text-muted-foreground'}`}>{k.xianfa}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,340px)_1fr] md:items-start max-w-3xl mx-auto w-full">
        {/* 琴杆把位图 */}
        <div className="sticker tilt-l p-4 mx-auto w-full max-w-[340px]">
          <svg viewBox="0 0 340 560" className="w-full" role="img" aria-label={`${key.name}第一把位指法图`}>
            {/* 琴杆 */}
            <rect x="98" y="30" width="144" height="500" rx="10" fill="#8a5a3b" opacity="0.16" />
            {/* 千斤 */}
            <rect x="88" y={STRING_TOP - 10} width="164" height="14" rx="7" fill="hsl(var(--foreground))" />
            <text x="268" y={STRING_TOP + 1} fontSize="12" fill="hsl(var(--muted-foreground))">千斤</text>
            {/* 琴弦 */}
            <line x1={innerX} y1={STRING_TOP} x2={innerX} y2={stringBottom + 60} stroke="#9c8aa8" strokeWidth="3" />
            <line x1={outerX} y1={STRING_TOP} x2={outerX} y2={stringBottom + 60} stroke="#9c8aa8" strokeWidth="2" />
            <text x={innerX} y={stringBottom + 84} textAnchor="middle" fontSize="14" fill="hsl(var(--muted-foreground))">内弦</text>
            <text x={outerX} y={stringBottom + 84} textAnchor="middle" fontSize="14" fill="hsl(var(--muted-foreground))">外弦</text>

            {([['inner', innerX], ['outer', outerX]] as const).map(([s, x]) =>
              pos[s].map((n, i) => {
                const active = sel?.string === s && sel.idx === i
                const cy = n.finger === 0 ? STRING_TOP + 30 : yOf(n.ratio)
                return (
                  <g key={`${s}-${i}`}>
                    {/* 大大的可点区域 */}
                    <circle
                      cx={x}
                      cy={cy}
                      r="26"
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => pick(s, i)}
                      role="button"
                      aria-label={`${s === 'inner' ? '内弦' : '外弦'} ${n.fingerName} ${n.degree}${n.octave > 0 ? '（高音）' : ''}`}
                    >
                      <title>{`${n.fingerName} · 唱 ${n.degree}`}</title>
                    </circle>
                    <circle
                      cx={x}
                      cy={cy}
                      r={active ? 17 : 13}
                      fill={active ? 'hsl(var(--tool-finger-deep))' : n.finger === 0 ? '#fff' : 'hsl(var(--tool-finger))'}
                      stroke="hsl(var(--foreground))"
                      strokeWidth="2"
                      className="pointer-events-none"
                      style={{ transition: 'all 0.15s' }}
                    />
                    <g className="pointer-events-none" color={active ? '#fff' : 'hsl(var(--foreground))'}>
                      <JianpuLabel note={n} x={x} y={cy - 1} active={active} />
                    </g>
                    {/* 指法标注：内弦在左、外弦在右，避免中间重叠 */}
                    <text
                      x={x + (s === 'inner' ? -34 : 34)}
                      y={cy + 5}
                      textAnchor={s === 'inner' ? 'end' : 'start'}
                      fontSize="13"
                      fill="hsl(var(--muted-foreground))"
                    >
                      {n.fingerName}
                    </text>
                  </g>
                )
              }),
            )}
            {halfMarks(pos.inner, innerX)}
            {halfMarks(pos.outer, outerX)}
          </svg>
        </div>

        {/* 详情与操作 */}
        <div className="space-y-4">
          <div className="sticker tilt-r p-5" aria-live="polite">
            {selected ? (
              <>
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-4xl relative inline-block">
                    {selected.degree}
                    {selected.octave > 0 && <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-foreground" />}
                  </span>
                  <span className="font-display text-2xl">{selected.fingerName}</span>
                  <span className="text-muted-foreground">{sel?.string === 'inner' ? '内弦' : '外弦'}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  频率 {selected.freq.toFixed(1)} Hz
                  {selected.halfStepAbove && ' · 注意：这个音和上一个音是半音，手指要靠拢按'}
                  {selected.finger === 0 && ' · 空弦，手指不用按，直接拉响琴弦'}
                </p>
                <button onClick={() => playErhuTone(selected.freq, 1.2)} className="pill-btn bg-card mt-4 text-base min-h-[44px]">
                  <Play className="w-4 h-4" aria-hidden /> 再听一遍
                </button>
              </>
            ) : (
              <p className="text-muted-foreground">
                点一点琴弦上的圆点，就能听到这个音的声音，还会告诉你要用哪根手指按。绿色是把位音，白色是空弦。
              </p>
            )}
          </div>

          <button
            onClick={playScale}
            disabled={playingScale}
            className="pill-btn text-white w-full sm:w-auto"
            style={{ background: 'linear-gradient(135deg, hsl(var(--tool-finger)), hsl(var(--tool-finger-deep)))' }}
          >
            <Music2 className="w-5 h-5" aria-hidden />
            {playingScale ? '正在演奏音阶…' : `播放 ${key.name}音阶（从低到高）`}
          </button>

          <div className="rounded-3xl border-2 border-dashed border-foreground/40 p-5 text-sm text-muted-foreground space-y-1.5">
            <p className="font-display text-foreground text-base">给小朋友的话</p>
            <p>· 手腕放松，手指像小锤子一样竖起来按弦。</p>
            <p>· 标了「并拢」的地方，两根手指要挨在一起，不能分开。</p>
            <p>· 刚开始只练 D 调就好，拉熟了再换别的调。</p>
          </div>
        </div>
      </div>
    </div>
  )
}
