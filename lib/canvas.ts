export const CANVAS_WIDTH = 800
export const CANVAS_HEIGHT = 500

// 화면 크기가 달라도 같은 위치에 그릴 수 있도록 0~1 좌표를 사용한다.
export type Point = {
  x: number
  y: number
}

export type DrawLine = {
  from: Point
  to: Point
  color: string
  width: number // Canvas 내부 해상도 기준의 선 굵기
}

export function getCanvasPoint(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): Point {
  const rect = canvas.getBoundingClientRect()

  if (rect.width === 0 || rect.height === 0) {
    return { x: 0, y: 0 }
  }

  return {
    x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
  }
}

export function drawLine(canvas: HTMLCanvasElement, line: DrawLine) {
  const context = canvas.getContext("2d")
  if (!context) return

  const fromX = line.from.x * canvas.width
  const fromY = line.from.y * canvas.height
  const toX = line.to.x * canvas.width
  const toY = line.to.y * canvas.height

  context.save()
  context.strokeStyle = line.color
  context.fillStyle = line.color
  context.lineWidth = line.width
  context.lineCap = "round"
  context.lineJoin = "round"
  context.beginPath()

  if (fromX === toX && fromY === toY) {
    // 마우스를 움직이지 않고 클릭한 경우에도 점을 남긴다.
    context.arc(fromX, fromY, line.width / 2, 0, Math.PI * 2)
    context.fill()
  } else {
    context.moveTo(fromX, fromY)
    context.lineTo(toX, toY)
    context.stroke()
  }

  context.restore()
}

export function clearCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")
  if (!context) return

  context.clearRect(0, 0, canvas.width, canvas.height)
}
