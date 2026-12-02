// 五线谱调号展示：高音谱号 + 按标准位置排列的升降号
import type { KeyInfo } from '@/lib/music'

// 高音谱表中各升降号的位置（pos：0=下一线 E4，每+1 高半个间线距）
const SHARP_POS = [8, 5, 9, 6, 3, 7, 4] // F♯ C♯ G♯ D♯ A♯ E♯ B♯
const FLAT_POS = [4, 7, 3, 6, 2, 5, 8] // B♭ E♭ A♭ D♭ G♭ C♭ F♭

const LINE_Y = [32, 40, 48, 56, 64] // 五条线（自上而下）
const posToY = (pos: number) => 64 - pos * 4

/**
 * 真正的高音谱号字形（内嵌 ClefFont，来自 Noto Music 的 𝄞）。
 * 坐标已按五线 y=32..64 校准：螺旋中心正好落在 G 线（y=56）上，
 * 字形整体约 y=18（顶线上方）到 y=80（底线下方），和印刷谱一致。
 */
export function TrebleClef() {
  return (
    <text x={5} y={66} fontSize={36} fill="#563e79" style={{ fontFamily: "'ClefFont'" }}>
      {'\u{1D11E}'}
    </text>
  )
}

export default function KeyStaff({ keyInfo }: { keyInfo: KeyInfo }) {
  const { kind, count } = keyInfo
  // C 大调要留出一行说明文字的宽度
  const width = count === 0 ? 196 : 52 + count * 16 + 14
  const positions = (kind === 'sharp' ? SHARP_POS : FLAT_POS).slice(0, count)

  return (
    <svg
      viewBox={`0 0 ${width} 96`}
      width={Math.min(width, 320)}
      role="img"
      aria-label={`${keyInfo.label}的调号：${count === 0 ? '没有升降号' : `${count} 个${kind === 'sharp' ? '升' : '降'}号`}`}
      className="max-w-full"
    >
      {/* 五线 */}
      {LINE_Y.map((y) => (
        <line key={y} x1="2" y1={y} x2={width - 2} y2={y} stroke="#563e79" strokeWidth="1.6" />
      ))}
      <TrebleClef />
      {/* 升降号（ClefFont 专业字形，中心对齐所在线/间） */}
      {positions.map((pos, i) => {
        const cx = 48 + i * 16
        // 字形中心相对基线的偏移已实测：♯ 0.135em、♭（碗口中心）0.11em；墨水中线约在 x+4.8
        return (
          <text
            key={i}
            x={cx - 4.8}
            y={posToY(pos) + (kind === 'sharp' ? 4.3 : 3.5)}
            fontSize={32}
            fill="#563e79"
            style={{ fontFamily: "'ClefFont'" }}
          >
            {kind === 'sharp' ? '♯' : '♭'}
          </text>
        )
      })}
      {count === 0 && (
        <text
          x={40}
          y={48}
          fontSize="12"
          fill="#563e79"
          dominantBaseline="central"
          style={{ fontFamily: "'ZCOOL KuaiLe', sans-serif" }}
        >
          干干净净，没有升降号
        </text>
      )}
    </svg>
  )
}
