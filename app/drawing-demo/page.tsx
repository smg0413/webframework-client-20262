"use client"

import { useState } from "react"
import DrawingBoard from "@/components/game/DrawingBoard"
import type { DrawLine } from "@/lib/canvas"

export default function DrawingDemoPage() {
  const [lines, setLines] = useState<DrawLine[]>([])
  const [canDraw, setCanDraw] = useState(true)

  function addLine(line: DrawLine) {
    setLines((previous) => [...previous, line])
  }

  function clearDrawing() {
    setLines([])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-600">캐치마인드</p>
          <h1 className="text-2xl font-bold text-slate-900">그림판 연습</h1>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={canDraw}
            onChange={(event) => setCanDraw(event.target.checked)}
            className="size-4 accent-blue-600"
          />
          그리기 허용
        </label>
      </div>

      <p className="text-sm text-slate-600">
        마우스나 손가락으로 그려 보세요. 아래 보기 화면에도 같은 그림이 표시됩니다.
      </p>

      <DrawingBoard
        lines={lines}
        onDraw={addLine}
        onClear={clearDrawing}
        canDraw={canDraw}
      />

      <div className="max-w-md space-y-2">
        <h2 className="font-semibold text-slate-800">보기 화면</h2>
        <DrawingBoard
          lines={lines}
          onDraw={addLine}
          onClear={clearDrawing}
          canDraw={false}
        />
      </div>
    </div>
  )
}
