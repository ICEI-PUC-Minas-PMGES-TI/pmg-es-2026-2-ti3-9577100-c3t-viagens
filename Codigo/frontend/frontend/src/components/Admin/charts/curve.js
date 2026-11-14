/** Utilitários de desenho compartilhados pelos gráficos SVG. */

/** Curva suave que não "estoura" entre os pontos (interpolação cúbica monotônica). */
export function monotonePath(points) {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M ${points[0].x} ${points[0].y}`
  if (n === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`

  const dx = []
  const slope = []
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = points[i + 1].x - points[i].x
    slope[i] = dx[i] === 0 ? 0 : (points[i + 1].y - points[i].y) / dx[i]
  }

  const t = new Array(n)
  t[0] = slope[0]
  t[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i += 1) {
    if (slope[i - 1] * slope[i] <= 0) {
      t[i] = 0
    } else {
      const w = 3 * (dx[i - 1] + dx[i])
      t[i] = w / ((w + dx[i]) / slope[i - 1] + (w + dx[i - 1]) / slope[i])
    }
  }

  const r = (v) => Math.round(v * 100) / 100
  let d = `M ${r(points[0].x)} ${r(points[0].y)}`
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i] / 3
    d += ` C ${r(points[i].x + h)} ${r(points[i].y + t[i] * h)}, ${r(points[i + 1].x - h)} ${r(
      points[i + 1].y - t[i + 1] * h,
    )}, ${r(points[i + 1].x)} ${r(points[i + 1].y)}`
  }
  return d
}

/** Escala "bonita" (1, 2, 2,5, 5, 10 × 10^k) com `ticks` intervalos. */
export function niceScale(maxValue, ticks = 4, integer = false) {
  if (!maxValue || maxValue <= 0) return { max: ticks, step: 1 }
  const rough = maxValue / ticks
  const pow = 10 ** Math.floor(Math.log10(rough))
  const frac = rough / pow
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10
  let step = nice * pow
  if (integer) step = Math.max(1, Math.ceil(step))
  return { max: step * ticks, step }
}

/** Retângulo com cantos arredondados só em cima (barras verticais). */
export function roundedTopRect(x, y, w, h, radius) {
  const r = Math.max(0, Math.min(radius, w / 2, h))
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}
