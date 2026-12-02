// 麦克风实时音高检测（自相关法，针对童声 150–900Hz 优化）

export interface PitchDetector {
  /** 当前检测到的频率，无信号/不可信时为 null */
  freq: () => number | null
  /** 当前音量 0–1（用于显示"在唱"状态） */
  level: () => number
  stop: () => void
}

export async function createPitchDetector(onError?: (msg: string) => void): Promise<PitchDetector | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    })
    const ac = new AudioContext()
    await ac.resume()
    const source = ac.createMediaStreamSource(stream)
    const analyser = ac.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)

    const buf = new Float32Array(analyser.fftSize)
    let running = true

    const detect = (): number | null => {
      analyser.getFloatTimeDomainData(buf)
      // 音量（RMS）
      let sum = 0
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
      const rms = Math.sqrt(sum / buf.length)
      if (rms < 0.015) return null

      // 自相关
      const SIZE = buf.length
      const half = SIZE / 2
      const corr = new Float32Array(half)
      for (let lag = 0; lag < half; lag++) {
        let s = 0
        for (let i = 0; i < half; i++) s += buf[i] * buf[i + lag]
        corr[lag] = s
      }
      // 找第一个下降后的最大峰
      let d = 0
      while (d < half - 1 && corr[d] > corr[d + 1]) d++
      let maxPos = -1
      let maxVal = -Infinity
      for (let i = d; i < half; i++) {
        if (corr[i] > maxVal) {
          maxVal = corr[i]
          maxPos = i
        }
      }
      if (maxPos <= 0) return null
      // 抛物线插值提高精度
      const x0 = corr[maxPos - 1] ?? 0
      const x1 = corr[maxPos]
      const x2 = corr[maxPos + 1] ?? 0
      const a = (x0 + x2 - 2 * x1) / 2
      const shift = a !== 0 ? (x0 - x2) / (4 * a) : 0
      const period = maxPos + shift
      const freq = ac.sampleRate / period
      // 置信度：峰值相关 / 零延迟相关
      const confidence = maxVal / (corr[0] || 1)
      if (confidence < 0.5) return null
      if (freq < 140 || freq > 950) return null // 童声范围外丢弃
      return freq
    }

    return {
      freq: () => (running ? detect() : null),
      level: () => {
        if (!running) return 0
        analyser.getFloatTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        return Math.min(1, Math.sqrt(sum / buf.length) * 6)
      },
      stop: () => {
        running = false
        stream.getTracks().forEach((t) => t.stop())
        void ac.close()
      },
    }
  } catch {
    onError?.('麦克风没有打开哦：请在浏览器地址栏点"允许"使用麦克风，然后重试。')
    return null
  }
}
