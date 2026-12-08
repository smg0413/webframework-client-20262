"use client"

import { useEffect, useRef, useState } from "react"
import type { PointerEvent } from "react"
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  clearCanvas,
  drawLine,
  getCanvasPoint,
} from "@/lib/canvas"
import type { DrawLine, Point } from "@/lib/canvas"

type Props = {
  lines: readonly DrawLine[]
  onDraw: (line: DrawLine) => void
  onClear: () => void
  canDraw?: boolean
}

const COLORS = [
  { name: "검정", value: "#111827" },
  { name: "빨강", value: "#ef4444" },
  { name: "파랑", value: "#2563eb" },
  { name: "초록", value: "#16a34a" },
  { name: "노랑", value: "#f6f34a" },
]

export default function DrawingBoard({
  lines,
  onDraw,
  onClear,
  canDraw = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const renderedLinesRef = useRef<readonly DrawLine[]>([])
  const pointerRef = useRef<{ id: number; point: Point } | null>(null)

  const [color, setColor] = useState(COLORS[0].value)
  const [width, setWidth] = useState(4)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const previous = renderedLinesRef.current
    const onlyAppended =
      lines.length >= previous.length &&
      previous.every((line, index) => line === lines[index])

    if (!onlyAppended) {
      clearCanvas(canvas)
      pointerRef.current = null
    }

    // 입력할 때마다 기존 그림 전체를 다시 그리지 않고 새 선만 추가한다.
    const start = onlyAppended ? previous.length : 0
    for (let index = start; index < lines.length; index++) {
      drawLine(canvas, lines[index])
    }

    renderedLinesRef.current = lines
  }, [lines])

  useEffect(() => {
    if (canDraw) return

    const canvas = canvasRef.current
    const pointer = pointerRef.current
    pointerRef.current = null

    if (canvas && pointer && canvas.hasPointerCapture(pointer.id)) {
      canvas.releasePointerCapture(pointer.id)
    }
  }, [canDraw])

  function startDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (!canDraw || !event.isPrimary || event.button !== 0) return

    const canvas = event.currentTarget
    const point = getCanvasPoint(canvas, event.clientX, event.clientY)

    canvas.setPointerCapture(event.pointerId)
    pointerRef.current = { id: event.pointerId, point }
    onDraw({ from: point, to: point, color, width })
  }

  function continueDrawing(event: PointerEvent<HTMLCanvasElement>) {
    const pointer = pointerRef.current
    if (!canDraw || !pointer || pointer.id !== event.pointerId) return

    if (event.pointerType === "mouse" && (event.buttons & 1) === 0) {
      stopDrawing(event)
      return
    }

    const point = getCanvasPoint(
      event.currentTarget,
      event.clientX,
      event.clientY,
    )

    if (pointer.point.x === point.x && pointer.point.y === point.y) return

    onDraw({ from: pointer.point, to: point, color, width })
    pointerRef.current = { id: event.pointerId, point }
  }

  function stopDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (pointerRef.current?.id !== event.pointerId) return

    pointerRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex min-h-16 flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
        {canDraw ? (
          <>
            <div className="flex gap-2" role="group" aria-label="펜 색상">
              {COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-label={`${item.name} 펜`}
                  aria-pressed={color === item.value}
                  onClick={() => setColor(item.value)}
                  className="size-7 rounded-full border-2 border-white outline-offset-2 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-slate-400"
                  style={{ backgroundColor: item.value }}
                />
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              굵기
              <select
                value={width}
                onChange={(event) => setWidth(Number(event.target.value))}
                className="rounded-md border border-slate-200 bg-white px-2 py-1"
              >
                <option value={2}>얇게</option>
                <option value={4}>보통</option>
                <option value={8}>굵게</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onClear}
              className="ml-auto rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              전체 지우기
            </button>
          </>
        ) : (
          <p className="text-sm text-slate-500">그림을 보는 중입니다.</p>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        aria-label={canDraw ? "그림을 그리는 영역" : "그림을 보는 영역"}
        className="block h-auto w-full select-none bg-white"
        style={{
          touchAction: canDraw ? "none" : "auto",
          cursor: canDraw ? "crosshair" : "default",
        }}
        onPointerDown={startDrawing}
        onPointerMove={continueDrawing}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        onLostPointerCapture={stopDrawing}
      >
        그림판을 사용하려면 Canvas를 지원하는 브라우저가 필요합니다.
      </canvas>
    </section>
  )
}
