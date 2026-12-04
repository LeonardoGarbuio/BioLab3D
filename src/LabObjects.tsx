import { useMemo, useEffect } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { Box, type Point } from './LabScene'

function wrappedLines(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const lines: string[] = []
  for (const paragraph of value.split('\n')) {
    let line = ''
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > width) {
        lines.push(line)
        line = word
      } else {
        line = next
      }
    }
    lines.push(line)
  }
  return lines
}

export function Plate({ at, width, height, title, detail, color = '#a9eed0', rotate, compact = false, onClick }: {
  at: Point; width: number; height: number; title: string; detail?: string; color?: string
  rotate?: Point; compact?: boolean; onClick?: () => void
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = Math.round(1024 * height / width)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#132833'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#395961'
    ctx.lineWidth = 8
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10)
    ctx.fillStyle = color
    ctx.fillRect(20, 16, 8, canvas.height - 32)
    ctx.textBaseline = detail ? 'top' : 'middle'
    if (compact) {
      const titleSize = Math.min(detail ? 90 : 178, Math.floor(canvas.height * (detail ? 0.42 : 0.57)))
      ctx.font = `700 ${titleSize}px Segoe UI, sans-serif`
      while (ctx.measureText(title).width > 911) {
        const size = Number(ctx.font.match(/(\d+)px/)?.[1] ?? 82)
        ctx.font = `700 ${size - 2}px Segoe UI, sans-serif`
      }
      ctx.textAlign = 'center'
      ctx.fillText(title, 524, detail ? canvas.height * 0.07 : canvas.height / 2)
      if (detail) {
        ctx.fillStyle = '#cfdfdf'
        ctx.font = `600 ${Math.min(60, Math.floor(canvas.height * 0.28))}px Segoe UI, sans-serif`
        ctx.fillText(detail, 524, canvas.height * 0.58)
      }
    } else {
      ctx.font = '700 88px Segoe UI, sans-serif'
      while (ctx.measureText(title).width > 914) {
        const size = Number(ctx.font.match(/(\d+)px/)?.[1] ?? 88)
        ctx.font = `700 ${size - 2}px Segoe UI, sans-serif`
      }
      ctx.fillText(title, 56, detail ? 35 : canvas.height / 2)
      if (detail) {
        ctx.fillStyle = '#d5e8e8'
        const top = 132
        const available = canvas.height - top - 18
        let size = Math.min(52, Math.floor((canvas.height - 144) / 4.5))
        ctx.font = `500 ${size}px Segoe UI, sans-serif`
        let lines = wrappedLines(ctx, detail, 907)
        while (size > 19 && lines.length * size * 1.18 > available) {
          size -= 2
          ctx.font = `500 ${size}px Segoe UI, sans-serif`
          lines = wrappedLines(ctx, detail, 907)
        }
        lines.forEach((line, index) => ctx.fillText(line, 56, top + index * size * 1.18))
      }
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [width, height, title, detail, color, compact])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <group position={[...at]} rotation={rotate && [...rotate]}>
      <Box at={[0, 0, -0.043]} size={[width + 0.035, height + 0.035, 0.064]} color="#55767b" />
      <mesh onClick={onClick && ((event) => { event.stopPropagation(); if (event.delta < 7) onClick() })}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  )
}
