import { useEffect, useRef, useState } from 'react'
import { BookOpen, Volume2, Music, Clock } from 'lucide-react'
import { playTone, playClick, getCtx } from '@/lib/audio'
import { midiToFreq } from '@/lib/music'
import { TrebleClef } from '@/components/KeyStaff'

/* ================= 共用：高音谱表坐标 ================= */

// pos 0 = 第一线 E4，每 +1 高一个间/线；范围 C4(pos -2) — A5(pos 10)，全部自然音
const POS_MIN = -2
const POS_MAX = 10
const LETTERS_FROM_E = ['E', 'F', 'G', 'A', 'B', 'C', 'D'] as const
const LETTER_TO_SOLFEGE: Record<string, string> = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' }

function posToMidi(pos: number): number {
  const STEP = [0, 1, 3, 5, 7, 8, 10] // 从 E 出发的自然音半音阶梯（E-F、B-C 是半音）
  const oct = Math.floor(pos / 7)
  const idx = ((pos % 7) + 7) % 7
  return 64 + oct * 12 + STEP[idx]
}
function posToLetter(pos: number): string {
  return LETTERS_FROM_E[(((pos % 7) + 7) % 7)]
}
const posSolfege = (p: number) => LETTER_TO_SOLFEGE[posToLetter(p)]

const LINE_Y = [32, 40, 48, 56, 64]
const posY = (pos: number) => 64 - pos * 4

/** 空心全音符（干净的圆环，无内圈线） */
function NoteHead({ x, y, active }: { x: number; y: number; active?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-18)`}>
      <ellipse rx="8" ry="5.6" fill={active ? 'var(--sunny)' : '#fffdf9'} stroke="#563e79" strokeWidth="3" />
    </g>
  )
}

/* ================= 五线谱认音小地图 ================= */

function NoteMap() {
  const [active, setActive] = useState<number | null>(null)
  const timerRef = useRef(0)
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const notes: number[] = []
  for (let p = POS_MIN; p <= POS_MAX; p++) notes.push(p)
  const w = 64 + notes.length * 26

  const hear = (p: number) => {
    playTone(midiToFreq(posToMidi(p)), 1.0, { volume: 0.3 })
    setActive(p)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setActive(null), 1000)
  }

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sky)' }}>
          <BookOpen size={14} /> 识谱
        </span>
        <h3 className="font-display text-lg">五线谱认音小地图</h3>
      </div>
      <p className="text-sm mb-3" style={{ opacity: 0.7 }}>
        从下加一线的 do 到上加一间的 la，合唱团常唱的音都在这张地图上。点一点音符，听一听、记住它的位置。
      </p>

      <div className="sticker-sm px-3 py-2 overflow-x-auto" style={{ background: '#fffdf9' }}>
        <svg viewBox={`0 0 ${w} 98`} width={Math.min(w, 640)} className="max-w-full block" role="img" aria-label="高音谱表上从 do 到 la 的全部自然音">
          {LINE_Y.map((ly) => (
            <line key={ly} x1="4" y1={ly} x2={w - 4} y2={ly} stroke="#563e79" strokeWidth="1.6" />
          ))}
          <TrebleClef />
          {notes.map((p, i) => {
            const x = 54 + i * 26
            const ledgers: number[] = []
            for (let lp = -2; lp >= p; lp -= 2) ledgers.push(lp)
            for (let lp = 10; lp <= p; lp += 2) ledgers.push(lp)
            return (
              <g key={p} onClick={() => hear(p)} style={{ cursor: 'pointer' }}>
                {/* 加大点击热区 */}
                <rect x={x - 13} y={posY(p) - 10} width="26" height="20" fill="transparent" />
                {ledgers.map((lp) => (
                  <line key={lp} x1={x - 11} y1={posY(lp)} x2={x + 11} y2={posY(lp)} stroke="#563e79" strokeWidth="1.6" />
                ))}
                <NoteHead x={x} y={posY(p)} active={active === p} />
                <text x={x} y={82} fontSize="10" textAnchor="middle" fill="#563e79" style={{ fontFamily: "'ZCOOL KuaiLe', sans-serif" }}>
                  {posToLetter(p)}
                </text>
                <text x={x} y={93} fontSize="9.5" textAnchor="middle" fill="#563e79" opacity="0.65" style={{ fontFamily: "'ZCOOL KuaiLe', sans-serif" }}>
                  {posSolfege(p)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="grid sm:grid-cols-2 gap-2 mt-3 text-xs leading-relaxed" style={{ opacity: 0.85 }}>
        <div className="sticker-sm px-3 py-2" style={{ background: 'var(--sky)' }}>
          <strong>五条线（从下往上）：</strong>mi、sol、si、re、fa——「mi sol si re fa，线上五兄弟」。
        </div>
        <div className="sticker-sm px-3 py-2" style={{ background: 'var(--lilac)' }}>
          <strong>四个间（从下往上）：</strong>fa、la、do、mi——刚好拼成 fa la do mi。
        </div>
      </div>
    </div>
  )
}

/* ================= 音符的长短 ================= */

interface ValueItem {
  id: 'whole' | 'half' | 'quarter' | 'eighth' | 'rest'
  name: string
  cn: string
  desc: string
}

const VALUES: ValueItem[] = [
  { id: 'whole', name: '全音符', cn: '唱满四拍', desc: '白白胖胖没尾巴，数「1-2-3-4」一口气唱完' },
  { id: 'half', name: '二分音符', cn: '唱两拍', desc: '白脑袋带小尾巴，数「1-2」拖住别松气' },
  { id: 'quarter', name: '四分音符', cn: '唱一拍', desc: '黑脑袋带小尾巴，数「1」就唱完' },
  { id: 'eighth', name: '八分音符', cn: '唱半拍', desc: '尾巴上多面小旗子，一拍里能挤下两个' },
  { id: 'rest', name: '四分休止符', cn: '安静一拍', desc: '小闪电一出现，闭上嘴巴停一拍' },
]

function ValueGlyph({ id, w = 48, h = 44 }: { id: ValueItem['id']; w?: number; h?: number }) {
  const ink = '#563e79'
  if (id === 'whole') {
    return (
      <svg width={w} height={h} viewBox="0 0 48 44">
        <g transform="translate(24 22) rotate(-18)">
          <ellipse rx="10" ry="7" fill="#fffdf9" stroke={ink} strokeWidth="3" />
        </g>
      </svg>
    )
  }
  if (id === 'half') {
    return (
      <svg width={w} height={h} viewBox="0 0 48 44">
        <line x1="29" y1="33" x2="29" y2="6" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        <g transform="translate(21 33) rotate(-18)">
          <ellipse rx="8" ry="5.6" fill="#fffdf9" stroke={ink} strokeWidth="2.8" />
        </g>
      </svg>
    )
  }
  if (id === 'quarter') {
    return (
      <svg width={w} height={h} viewBox="0 0 48 44">
        <line x1="29" y1="33" x2="29" y2="6" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="21" cy="33" rx="8" ry="5.6" fill={ink} transform="rotate(-18 21 33)" />
      </svg>
    )
  }
  if (id === 'eighth') {
    return (
      <svg width={w} height={h} viewBox="0 0 48 44">
        <line x1="29" y1="33" x2="29" y2="6" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M29 6 C 36 9 39 14 37 21 C 35 15 32 12 29 11 Z" fill={ink} />
        <ellipse cx="21" cy="33" rx="8" ry="5.6" fill={ink} transform="rotate(-18 21 33)" />
      </svg>
    )
  }
  // 四分休止符（小闪电）
  return (
    <svg width={w} height={h} viewBox="0 0 48 44">
      <path d="M27 5 L18 15 L26 21 L17 31 C20 31 24 32 25 36" stroke={ink} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 时值示范：4/4 一小节，先数拍（强-弱-弱-弱），音符在第 1 拍响起 */
function playValueDemo(id: ValueItem['id']) {
  const ac = getCtx()
  const beat = 0.5
  const t0 = ac.currentTime + 0.15
  for (let i = 0; i < 4; i++) playClick(i === 0, t0 + i * beat)
  const tone = (delayBeats: number, lenBeats: number) =>
    window.setTimeout(
      () => playTone(392, Math.max(0.12, lenBeats * beat * 0.92), { volume: 0.3, vibrato: false }),
      150 + delayBeats * beat * 1000,
    )
  if (id === 'whole') tone(0, 4)
  else if (id === 'half') tone(0, 2)
  else if (id === 'quarter') tone(0, 1)
  else if (id === 'eighth') {
    tone(0, 0.5)
    tone(0.5, 0.5)
  } else {
    // 休止符：第 1 拍安静，后面三拍各唱一个音
    tone(1, 1)
    tone(2, 1)
    tone(3, 1)
  }
}

/** 时值小梯子：1 个全音符 = 2 个二分 = 4 个四分 = 8 个八分 */
function ValueTree() {
  const rows: Array<{ id: ValueItem['id']; n: number; text: string }> = [
    { id: 'whole', n: 1, text: '1 个全音符 = 4 拍' },
    { id: 'half', n: 2, text: '2 个二分音符 = 每个 2 拍' },
    { id: 'quarter', n: 4, text: '4 个四分音符 = 每个 1 拍' },
    { id: 'eighth', n: 8, text: '8 个八分音符 = 每个半拍' },
  ]
  return (
    <div className="sticker-sm px-4 py-3 mt-4" style={{ background: 'var(--sunny)' }}>
      <div className="font-bold text-sm mb-2 text-center">时值小梯子：它们是一家人</div>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.id} className="flex items-center gap-2">
            <div className="flex items-center justify-start gap-1 shrink-0" style={{ width: '46%' }}>
              {Array.from({ length: r.n }, (_, i) => (
                <ValueGlyph key={i} id={r.id} w={r.n > 4 ? 16 : 26} h={r.n > 4 ? 15 : 24} />
              ))}
            </div>
            <div className="text-xs font-bold">{r.text}</div>
          </div>
        ))}
      </div>
      <p className="text-xs mt-3 leading-relaxed" style={{ opacity: 0.75 }}>
        还有个小窍门：音符右边点一个小圆点叫<strong>「附点」</strong>，表示多唱它的一半——附点二分音符 = 2 拍 + 1 拍 = 3 拍。
      </p>
    </div>
  )
}

function NoteValues() {
  const [playingId, setPlayingId] = useState<string | null>(null)
  const timerRef = useRef(0)
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const demo = (id: ValueItem['id']) => {
    playValueDemo(id)
    setPlayingId(id)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setPlayingId(null), 2400)
  }

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sky)' }}>
          <Clock size={14} /> 时值
        </span>
        <h3 className="font-display text-lg">数一数，音有多长</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        音符不光有高矮，还有长短。点「听一听」，跟着哒哒的数拍声，听听它唱了几拍。
      </p>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {VALUES.map((v) => (
          <div key={v.id} className="sticker-sm p-3 flex flex-col items-center text-center gap-1.5">
            <div className="h-11 flex items-center justify-center">
              <ValueGlyph id={v.id} />
            </div>
            <div className="font-bold text-sm">{v.name}</div>
            <div className="pill-tag !text-[11px] !py-0 !px-2" style={{ background: 'var(--sunny)' }}>{v.cn}</div>
            <p className="text-xs leading-snug" style={{ opacity: 0.7 }}>{v.desc}</p>
            <button
              className="btn-chunky !min-h-[40px] !py-1 !px-3 text-xs mt-1"
              style={playingId === v.id ? { background: 'var(--sunny)' } : undefined}
              onClick={() => demo(v.id)}
            >
              <Volume2 size={14} /> {playingId === v.id ? '听——' : '听一听'}
            </button>
          </div>
        ))}
      </div>
      <ValueTree />
    </div>
  )
}

/* ================= 拍号小钟表 ================= */

interface MeterItem {
  id: string
  name: string
  beats: number
  pattern: string[] // 每拍的强弱
  feel: string
  beatSec: number
}

const METERS: MeterItem[] = [
  { id: '44', name: '4/4 拍', beats: 4, pattern: ['强', '弱', '次强', '弱'], feel: '最常见的拍子，走得稳稳当当', beatSec: 0.42 },
  { id: '34', name: '3/4 拍', beats: 3, pattern: ['强', '弱', '弱'], feel: '圆舞曲的感觉：蹦-擦-擦，转个圈', beatSec: 0.42 },
  { id: '24', name: '2/4 拍', beats: 2, pattern: ['强', '弱'], feel: '像排队走路：左-右、左-右', beatSec: 0.42 },
  { id: '68', name: '6/8 拍', beats: 6, pattern: ['强', '弱', '弱', '次强', '弱', '弱'], feel: '像小船摇呀摇，两大拍里各晃三下', beatSec: 0.24 },
]

function playMeterDemo(m: MeterItem, onBeat?: (i: number) => void) {
  const ac = getCtx()
  const t0 = ac.currentTime + 0.12
  const total = m.beats * 2 // 打两小节
  for (let i = 0; i < total; i++) {
    const strong = m.pattern[i % m.beats] === '强'
    playClick(strong, t0 + i * m.beatSec)
    if (onBeat) window.setTimeout(() => onBeat(i % m.beats), 120 + i * m.beatSec * 1000)
  }
  return total * m.beatSec * 1000 + 200
}

function TimeSignatures() {
  const [state, setState] = useState<{ id: string; beat: number } | null>(null)
  const timerRef = useRef(0)
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const demo = (m: MeterItem) => {
    window.clearTimeout(timerRef.current)
    setState({ id: m.id, beat: -1 })
    const ms = playMeterDemo(m, (b) => setState({ id: m.id, beat: b }))
    timerRef.current = window.setTimeout(() => setState(null), ms)
  }

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sky)' }}>
          <Clock size={14} /> 拍号
        </span>
        <h3 className="font-display text-lg">拍号是音乐的脚印</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        拍号写在谱子开头，像一个小分数：上面的数字 = 每小节有几拍，下面的数字 = 用哪种音符当一拍。
        点「听一听」，跟着哒哒声感受每小节的强弱脚印（重拍声音高）。
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {METERS.map((m) => {
          const playing = state?.id === m.id
          return (
            <div key={m.id} className="sticker-sm p-3 flex flex-col items-center text-center gap-1.5">
              <div className="font-display text-xl leading-none">{m.name}</div>
              <div className="flex flex-wrap justify-center gap-1 my-1">
                {m.pattern.map((p, i) => (
                  <span
                    key={i}
                    className="pill-tag !text-[10px] !py-0 !px-1.5 transition-colors"
                    style={{
                      background: playing && state.beat === i ? 'var(--sunny)' : p === '强' ? 'var(--salmon)' : p === '次强' ? 'var(--lilac)' : '#fffdf9',
                      color: playing && state.beat === i ? 'var(--ink)' : undefined,
                    }}
                  >
                    {p}
                  </span>
                ))}
              </div>
              <p className="text-xs leading-snug" style={{ opacity: 0.7 }}>{m.feel}</p>
              <button
                className="btn-chunky !min-h-[40px] !py-1 !px-3 text-xs mt-1"
                style={playing ? { background: 'var(--sunny)' } : undefined}
                onClick={() => demo(m)}
              >
                <Volume2 size={14} /> {playing ? '听——' : '听一听'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ================= 音乐记号小词典 ================= */

interface MarkItem {
  id: string
  name: string
  cn: string
  desc: string
  demo?: 'pp' | 'p' | 'mf' | 'f' | 'cresc' | 'dim'
  glyph: 'text' | 'cresc' | 'dim' | 'repeat' | 'fermata' | 'staccato' | 'slur' | 'breath'
  text?: string
}

const MARKS: MarkItem[] = [
  { id: 'p', name: 'p（piano）', cn: '弱', desc: '轻轻地唱，像说悄悄话', demo: 'p', glyph: 'text', text: 'p' },
  { id: 'f', name: 'f（forte）', cn: '强', desc: '放开声音唱，但绝不是喊', demo: 'f', glyph: 'text', text: 'f' },
  { id: 'mf', name: 'mf（mezzo-forte）', cn: '中强', desc: '比强弱一点，最常用的音量', demo: 'mf', glyph: 'text', text: 'mf' },
  { id: 'pp', name: 'pp（pianissimo）', cn: '很弱', desc: '比 p 更轻，用气托着声音走', demo: 'pp', glyph: 'text', text: 'pp' },
  { id: 'cresc', name: '渐强（cresc.）', cn: '渐强', desc: '声音像小火车开过来，越来越大', demo: 'cresc', glyph: 'cresc' },
  { id: 'dim', name: '渐弱（dim.）', cn: '渐弱', desc: '声音像小火车开远了，越来越小', demo: 'dim', glyph: 'dim' },
  { id: 'rit', name: 'rit.（ritardando）', cn: '渐慢', desc: '慢慢踩刹车，常出现在结尾', glyph: 'text', text: 'rit.' },
  { id: 'atempo', name: 'a tempo', cn: '回原速', desc: '回到原来的速度，别留恋慢下来', glyph: 'text', text: 'a tempo' },
  { id: 'repeat', name: '反复记号', cn: '再来一遍', desc: '看到它就把这一小段再唱一遍', glyph: 'repeat' },
  { id: 'fermata', name: '延长记号', cn: '自由延长', desc: '这个音可以拖长，看指挥的手', glyph: 'fermata' },
  { id: 'staccato', name: '跳音记号', cn: '短促弹跳', desc: '唱得短短的，像小皮球落地弹起', glyph: 'staccato' },
  { id: 'slur', name: '圆滑线', cn: '连贯', desc: '弧线下的音连成一条丝带，中间不断气', glyph: 'slur' },
  { id: 'breath', name: '换气记号', cn: '快吸气', desc: '在这里偷偷快速吸一口气', glyph: 'breath' },
]

function MarkGlyph({ item }: { item: MarkItem }) {
  const ink = '#563e79'
  if (item.glyph === 'text') {
    return <span className="font-display text-2xl">{item.text}</span>
  }
  if (item.glyph === 'cresc') {
    return <svg width="56" height="28" viewBox="0 0 56 28"><path d="M4 14 L52 4 M4 14 L52 24" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" /></svg>
  }
  if (item.glyph === 'dim') {
    return <svg width="56" height="28" viewBox="0 0 56 28"><path d="M52 14 L4 4 M52 14 L4 24" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" /></svg>
  }
  if (item.glyph === 'repeat') {
    return (
      <svg width="56" height="34" viewBox="0 0 56 34">
        <line x1="20" y1="4" x2="20" y2="30" stroke={ink} strokeWidth="2" />
        <line x1="26" y1="4" x2="26" y2="30" stroke={ink} strokeWidth="5" />
        <circle cx="34" cy="12" r="3" fill={ink} /><circle cx="34" cy="22" r="3" fill={ink} />
        <line x1="42" y1="4" x2="42" y2="30" stroke={ink} strokeWidth="5" />
        <line x1="48" y1="4" x2="48" y2="30" stroke={ink} strokeWidth="2" />
      </svg>
    )
  }
  if (item.glyph === 'fermata') {
    return (
      <svg width="56" height="34" viewBox="0 0 56 34">
        <path d="M8 24 C8 8 48 8 48 24" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="28" cy="20" r="3.4" fill={ink} />
      </svg>
    )
  }
  if (item.glyph === 'staccato') {
    return (
      <svg width="56" height="34" viewBox="0 0 56 34">
        <ellipse cx="22" cy="22" rx="8" ry="5.5" fill="none" stroke={ink} strokeWidth="2.5" transform="rotate(-18 22 22)" />
        <circle cx="40" cy="8" r="3.4" fill={ink} />
      </svg>
    )
  }
  if (item.glyph === 'slur') {
    return (
      <svg width="56" height="34" viewBox="0 0 56 34">
        <ellipse cx="12" cy="22" rx="5.5" ry="4" fill={ink} transform="rotate(-18 12 22)" />
        <ellipse cx="44" cy="22" rx="5.5" ry="4" fill={ink} transform="rotate(-18 44 22)" />
        <path d="M10 14 C 18 4 38 4 46 14" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    )
  }
  // breath
  return (
    <svg width="56" height="34" viewBox="0 0 56 34">
      <path d="M24 6 L32 20 L24 32" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 力度/渐强渐弱示范音 */
function playDynamic(kind: NonNullable<MarkItem['demo']>) {
  const ac = getCtx()
  const freq = 392 // sol
  if (kind === 'cresc' || kind === 'dim') {
    const t = ac.currentTime
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const from = kind === 'cresc' ? 0.04 : 0.4
    const to = kind === 'cresc' ? 0.4 : 0.04
    gain.gain.setValueAtTime(from, t)
    gain.gain.linearRampToValueAtTime(to, t + 1.6)
    gain.gain.linearRampToValueAtTime(0.0001, t + 1.9)
    osc.connect(gain).connect(ac.destination)
    osc.start(t)
    osc.stop(t + 2)
    return
  }
  const vol = { pp: 0.05, p: 0.1, mf: 0.24, f: 0.42 }[kind]
  playTone(freq, 1.0, { volume: vol, vibrato: false })
}

function MarkDictionary() {
  const [playingId, setPlayingId] = useState<string | null>(null)
  const timerRef = useRef(0)
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const demo = (item: MarkItem) => {
    if (!item.demo) return
    playDynamic(item.demo)
    setPlayingId(item.id)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setPlayingId(null), 2000)
  }

  return (
    <div className="sticker p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="pill-tag" style={{ background: 'var(--sky)' }}>
          <Music size={14} /> 小词典
        </span>
        <h3 className="font-display text-lg">谱面上的小暗号</h3>
      </div>
      <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
        这些记号在合唱谱里天天见。带小喇叭的可以点一点，用耳朵记住它。
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {MARKS.map((m) => (
          <div key={m.id} className="sticker-sm p-3 flex flex-col items-center text-center gap-1.5">
            <div className="h-9 flex items-center justify-center">
              <MarkGlyph item={m} />
            </div>
            <div className="font-bold text-sm">{m.name}</div>
            <div className="pill-tag !text-[11px] !py-0 !px-2" style={{ background: 'var(--sky)' }}>{m.cn}</div>
            <p className="text-xs leading-snug" style={{ opacity: 0.7 }}>{m.desc}</p>
            {m.demo && (
              <button
                className="btn-chunky !min-h-[40px] !py-1 !px-3 text-xs mt-1"
                style={playingId === m.id ? { background: 'var(--sunny)' } : undefined}
                onClick={() => demo(m)}
              >
                <Volume2 size={14} /> {playingId === m.id ? '听——' : '听示范'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ================= 主板块 ================= */

export default function Reading() {
  return (
    <div className="space-y-6">
      <NoteMap />
      <NoteValues />
      <TimeSignatures />
      <MarkDictionary />
      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--sky)' }}>
        <strong>看谱小秘诀：</strong>拿到新谱子别急着唱，先找三样东西——调号（哪些音要升降）、拍号（音乐的脚印）、
        还有小暗号（哪里强哪里弱、哪里反复）。再看看音符的高矮和长短，心里有谱了，开口就稳啦。
      </div>
    </div>
  )
}
