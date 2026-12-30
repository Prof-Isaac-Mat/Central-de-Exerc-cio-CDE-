import type { ExerciseDiagram, FadingLevel } from '../types';

interface GeometryDiagramProps {
  diagram: ExerciseDiagram;
  fadingLevel: FadingLevel;
  hintOpen: boolean;
  hintStage: number;
  solved: boolean;
}

const FAMILY_STROKE = ['#1B4F72', '#0F766E', '#B45309'];
const FAMILY_MARK = ['●', '▲', '■'];

const DEFAULT_PERIMETER_VERTICES: [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
] = [
  [90, 68],
  [310, 68],
  [370, 148],
  [90, 148],
];

/** Evaluates a simple polynomial in x (e.g. "3x² + 5x + 2") at a positive value. */
function evalPolyAt(expr: string, x: number): number {
  const clean = expr
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  const terms = clean.replace(/-/g, '+-').split('+').filter(Boolean);
  let total = 0;
  for (const term of terms) {
    const match = term.match(/^(-?\d*)(?:x(?:\^(\d+))?)?$/);
    if (!match) continue;
    const rawCoeff = match[1];
    const hasX = term.includes('x');
    const coeff =
      rawCoeff === '' ? (hasX ? 1 : 0) : rawCoeff === '-' ? -1 : Number(rawCoeff);
    const exp = hasX ? (match[2] ? Number(match[2]) : 1) : 0;
    total += coeff * Math.pow(x, exp);
  }
  return Math.max(1, total);
}

/** Computes midpoint label position pushed cleanly outward from a clockwise SVG edge. */
function edgeLabelPosition(
  p1: [number, number],
  p2: [number, number],
  offset: number
): { x: number; y: number } {
  const mx = (p1[0] + p2[0]) / 2;
  const my = (p1[1] + p2[1]) / 2;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy) || 1;
  // Clockwise winding in SVG coordinates (y down): outward normal is (dy/len, -dx/len)
  const nx = dy / len;
  const ny = -dx / len;
  return { x: mx + nx * offset, y: my + ny * offset };
}

export function GeometryDiagram({
  diagram,
  fadingLevel,
  hintOpen,
  hintStage,
  solved,
}: GeometryDiagramProps) {
  // In Level 3 (complete fading), visual highlights stay OFF until the student solves the problem.
  const showVisualSupport = fadingLevel === 'level-2' && (hintOpen || solved);

  const statusNote =
    fadingLevel === 'level-3' && !solved
      ? 'Esquema geométrico · Nível 3 (sem destaques visuais)'
      : showVisualSupport
        ? 'Mediação visual ativa acompanhando a dica'
        : 'Representação geométrica do problema';

  return (
    <figure className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">{diagram.caption}</span>
        <span>{statusNote}</span>
      </div>

      <div className="w-full overflow-x-auto">
        {diagram.type === 'polygon-perimeter' && (() => {
          const verts = diagram.vertices ?? DEFAULT_PERIMETER_VERTICES;
          const [tl, tr, br, bl] = verts;
          const cx = (tl[0] + tr[0] + br[0] + bl[0]) / 4;
          const cy = (tl[1] + tr[1] + br[1] + bl[1]) / 4;
          const polygonPoints = verts.map(([px, py]) => `${px},${py}`).join(' ');

          return (
            <svg
              viewBox="0 0 460 228"
              role="img"
              aria-label={diagram.caption}
              className="w-full max-w-lg mx-auto h-auto select-none"
            >
              {/* Filled plot body */}
              <polygon
                points={polygonPoints}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy - 4}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-medium"
              >
                Perímetro =
              </text>
              <text
                x={cx}
                y={cy + 11}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-medium"
              >
                soma dos 4 lados
              </text>

              {/* Individual sides so Level 2 can highlight families cleanly */}
              {diagram.sides.map((side) => {
                const color = showVisualSupport
                  ? FAMILY_STROKE[side.familyIndex % FAMILY_STROKE.length]
                  : '#1B4F72';
                const mark = showVisualSupport
                  ? `${FAMILY_MARK[side.familyIndex % FAMILY_MARK.length]} `
                  : '';

                let p1: [number, number];
                let p2: [number, number];
                let offset = 16;
                let textAnchor: 'start' | 'middle' | 'end' = 'middle';
                let dy = 0;

                if (side.position === 'top') {
                  p1 = tl;
                  p2 = tr;
                  offset = 18;
                  textAnchor = 'middle';
                  dy = -2;
                } else if (side.position === 'right') {
                  p1 = tr;
                  p2 = br;
                  offset = 16;
                  textAnchor = 'start';
                  dy = 4;
                } else if (side.position === 'bottom') {
                  p1 = br;
                  p2 = bl;
                  offset = 24;
                  textAnchor = 'middle';
                  dy = 0;
                } else {
                  p1 = bl;
                  p2 = tl;
                  offset = 16;
                  textAnchor = 'end';
                  dy = 4;
                }

                const labelPos = edgeLabelPosition(p1, p2, offset);

                return (
                  <g key={side.position}>
                    <line
                      x1={p1[0]}
                      y1={p1[1]}
                      x2={p2[0]}
                      y2={p2[1]}
                      stroke={color}
                      strokeWidth={showVisualSupport ? '3.5' : '2.5'}
                      strokeLinecap="round"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + dy}
                      textAnchor={textAnchor}
                      fill={color}
                      className="font-mono text-[14px] font-semibold"
                    >
                      {mark}
                      {side.label}
                    </text>
                  </g>
                );
              })}

              {/* Corner vertices */}
              {verts.map(([vx, vy], i) => (
                <circle key={i} cx={vx} cy={vy} r="3.5" fill="#1B4F72" />
              ))}

              <text
                x="230"
                y="219"
                textAnchor="middle"
                className="fill-slate-400 text-[10.5px]"
              >
                Esquema ilustrativo em escala proporcional (x &gt; 0)
              </text>
            </svg>
          );
        })()}

        {diagram.type === 'two-plots-compare' && (() => {
          const valA = evalPolyAt(diagram.exprA, 3);
          const valB = evalPolyAt(diagram.exprB, 3);
          const maxVal = Math.max(valA, valB);
          const baseW = 196;
          const baseH = 112;
          const scaleA = Math.min(1, Math.max(0.72, Math.sqrt(valA / maxVal)));
          const scaleB = Math.min(1, Math.max(0.72, Math.sqrt(valB / maxVal)));

          const wA = Math.round(baseW * scaleA);
          const hA = Math.round(baseH * scaleA);
          const wB = Math.round(baseW * scaleB);
          const hB = Math.round(baseH * scaleB);

          const gap = 22;
          const opDiameter = 36;
          const totalW = wA + gap + opDiameter + gap + wB;
          const startX = Math.round((480 - totalW) / 2);
          const centerY = 88;

          const xA = startX;
          const yA = Math.round(centerY - hA / 2);
          const opCx = startX + wA + gap + opDiameter / 2;
          const xB = opCx + opDiameter / 2 + gap;
          const yB = Math.round(centerY - hB / 2);

          return (
            <svg
              viewBox="0 0 480 192"
              role="img"
              aria-label={diagram.caption}
              className="w-full max-w-lg mx-auto h-auto select-none"
            >
              {/* Plot A */}
              <rect
                x={xA}
                y={yA}
                width={wA}
                height={hA}
                rx="8"
                fill="#FFFFFF"
                stroke="#1B4F72"
                strokeWidth="2.5"
              />
              <text
                x={xA + wA / 2}
                y={centerY - 12}
                textAnchor="middle"
                className="fill-slate-500 text-[12px] font-semibold"
              >
                {diagram.labelA}
              </text>
              <text
                x={xA + wA / 2}
                y={centerY + 14}
                textAnchor="middle"
                className="fill-[#1B4F72] font-mono text-[13.5px] font-bold"
              >
                {diagram.exprA}
              </text>

              {/* Operation symbol */}
              <circle
                cx={opCx}
                cy={centerY}
                r="18"
                fill={showVisualSupport && diagram.operation === '-' ? '#FEF3C7' : '#EBF5FB'}
                stroke={showVisualSupport && diagram.operation === '-' ? '#B45309' : '#1B4F72'}
                strokeWidth="2"
              />
              <text
                x={opCx}
                y={centerY + 6}
                textAnchor="middle"
                fill={showVisualSupport && diagram.operation === '-' ? '#92400E' : '#1B4F72'}
                className="font-mono text-[20px] font-bold"
              >
                {diagram.operation === '-' ? '−' : '+'}
              </text>

              {/* Plot B */}
              <rect
                x={xB}
                y={yB}
                width={wB}
                height={hB}
                rx="8"
                fill={showVisualSupport && diagram.operation === '-' ? '#FFFBEB' : '#FFFFFF'}
                stroke={showVisualSupport && diagram.operation === '-' ? '#B45309' : '#2874A6'}
                strokeWidth="2.5"
                strokeDasharray={showVisualSupport && diagram.operation === '-' ? '6 4' : undefined}
              />
              <text
                x={xB + wB / 2}
                y={centerY - 11}
                textAnchor="middle"
                className="fill-slate-500 text-[12px] font-semibold"
              >
                {diagram.labelB}
              </text>
              <text
                x={xB + wB / 2}
                y={centerY + 13}
                textAnchor="middle"
                className="fill-slate-900 font-mono text-[13px] font-bold"
              >
                {diagram.exprB}
              </text>

              {showVisualSupport && diagram.operation === '-' ? (
                <text
                  x="240"
                  y="168"
                  textAnchor="middle"
                  className="fill-amber-800 text-[11px] font-semibold"
                >
                  Atenção: o sinal (−) inverte todos os termos do segundo bloco
                </text>
              ) : (
                <text
                  x="240"
                  y="174"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10.5px]"
                >
                  Esquema ilustrativo em proporção aproximada (x &gt; 0)
                </text>
              )}
            </svg>
          );
        })()}

        {diagram.type === 'area-model' && (() => {
          const showSplit = showVisualSupport || solved;
          const showProducts = (showVisualSupport && hintStage >= 1) || solved;

          // Uniform scale across X and Y axes evaluated at a clean positive x so lengths stay faithful
          const sampleX = 6;
          const rawW0 = evalPolyAt(diagram.widthParts[0], sampleX);
          const rawW1 = evalPolyAt(diagram.widthParts[1], sampleX);
          const rawH0 = evalPolyAt(diagram.heightParts[0], sampleX);
          const rawH1 = evalPolyAt(diagram.heightParts[1], sampleX);

          const scale = Math.min(300 / (rawW0 + rawW1), 220 / (rawH0 + rawH1));
          const col0 = Math.round(rawW0 * scale);
          const col1 = Math.round(rawW1 * scale);
          const row0 = Math.round(rawH0 * scale);
          const row1 = Math.round(rawH1 * scale);

          const totalW = col0 + col1;
          const totalH = row0 + row1;
          const originX = Math.max(96, Math.round((460 - totalW) / 2) + 20);
          const topY = 50;
          const footerY = topY + totalH + 22;
          const viewBoxH = topY + totalH + (showProducts ? 52 : 38);

          const narrowCol1 = col1 < 76;
          const narrowRow1 = row1 < 54;
          const cellFont = (w: number, h: number) =>
            w < 76 || h < 54 ? 'font-mono text-[12px] font-semibold' : 'font-mono text-[14px] font-semibold';

          return (
            <svg
              viewBox={`0 0 460 ${viewBoxH}`}
              role="img"
              aria-label={diagram.caption}
              className="w-full max-w-lg mx-auto h-auto select-none"
            >
              {!showSplit ? (
                <>
                  {/* Clean unsplit rectangle (zero spoiler / Level 3 autonomous) */}
                  <rect
                    x={originX}
                    y={topY}
                    width={totalW}
                    height={totalH}
                    rx="4"
                    fill="#FFFFFF"
                    stroke="#1B4F72"
                    strokeWidth="2.5"
                  />
                  {/* Top total dimension */}
                  <text
                    x={originX + totalW / 2}
                    y={topY - 16}
                    textAnchor="middle"
                    className="fill-[#1B4F72] font-mono text-[15px] font-bold"
                  >
                    {diagram.widthParts[0]} + {diagram.widthParts[1]}
                  </text>
                  {/* Left total dimension */}
                  <text
                    x={originX - 14}
                    y={topY + totalH / 2 + 5}
                    textAnchor="end"
                    className="fill-[#1B4F72] font-mono text-[15px] font-bold"
                  >
                    {diagram.heightParts[0]} + {diagram.heightParts[1]}
                  </text>
                  <text
                    x={originX + totalW / 2}
                    y={topY + totalH / 2 + 5}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[15px] font-medium"
                  >
                    Área total = ?
                  </text>
                </>
              ) : (
                <>
                  {/* Partitioned Area Model (Semiotics of Distributive Property) */}
                  {/* Top-left cell (degree 2) */}
                  <rect
                    x={originX}
                    y={topY}
                    width={col0}
                    height={row0}
                    fill={showProducts ? '#EBF5FB' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Top-right cell (degree 1) */}
                  <rect
                    x={originX + col0}
                    y={topY}
                    width={col1}
                    height={row0}
                    fill={showProducts ? '#ECFDF5' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Bottom-left cell (degree 1) */}
                  <rect
                    x={originX}
                    y={topY + row0}
                    width={col0}
                    height={row1}
                    fill={showProducts ? '#ECFDF5' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Bottom-right cell (constant) */}
                  <rect
                    x={originX + col0}
                    y={topY + row0}
                    width={col1}
                    height={row1}
                    fill={showProducts ? '#FFFBEB' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />

                  {/* Partition dimension headers */}
                  <text
                    x={originX + col0 / 2}
                    y={topY - 15}
                    textAnchor="middle"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    {diagram.widthParts[0]}
                  </text>
                  <text
                    x={originX + col0 + col1 / 2}
                    y={topY - 15}
                    textAnchor="middle"
                    className={`fill-[#1B4F72] font-mono font-bold ${narrowCol1 ? 'text-[13px]' : 'text-[14px]'}`}
                  >
                    + {diagram.widthParts[1]}
                  </text>
                  <text
                    x={originX - 12}
                    y={topY + row0 / 2 + 5}
                    textAnchor="end"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    {diagram.heightParts[0]}
                  </text>
                  <text
                    x={originX - 12}
                    y={topY + row0 + row1 / 2 + 5}
                    textAnchor="end"
                    className={`fill-[#1B4F72] font-mono font-bold ${narrowRow1 ? 'text-[13px]' : 'text-[14px]'}`}
                  >
                    + {diagram.heightParts[1]}
                  </text>

                  {/* Cell contents */}
                  <text
                    x={originX + col0 / 2}
                    y={topY + row0 / 2 + 5}
                    textAnchor="middle"
                    className={`fill-[#154360] ${cellFont(col0, row0)}`}
                  >
                    {showProducts
                      ? `● ${diagram.cellProducts[0][0]}`
                      : diagram.cellExpressions[0][0]}
                  </text>
                  <text
                    x={originX + col0 + col1 / 2}
                    y={topY + row0 / 2 + 5}
                    textAnchor="middle"
                    className={`fill-emerald-900 ${cellFont(col1, row0)}`}
                  >
                    {showProducts
                      ? `▲ ${diagram.cellProducts[0][1]}`
                      : diagram.cellExpressions[0][1]}
                  </text>
                  <text
                    x={originX + col0 / 2}
                    y={topY + row0 + row1 / 2 + 5}
                    textAnchor="middle"
                    className={`fill-emerald-900 ${cellFont(col0, row1)}`}
                  >
                    {showProducts
                      ? `▲ ${diagram.cellProducts[1][0]}`
                      : diagram.cellExpressions[1][0]}
                  </text>
                  <text
                    x={originX + col0 + col1 / 2}
                    y={topY + row0 + row1 / 2 + 5}
                    textAnchor="middle"
                    className={`fill-amber-900 ${cellFont(col1, row1)}`}
                  >
                    {showProducts
                      ? `■ ${diagram.cellProducts[1][1]}`
                      : diagram.cellExpressions[1][1]}
                  </text>

                  {showProducts && (
                    <text
                      x={originX + totalW / 2}
                      y={footerY}
                      textAnchor="middle"
                      className="fill-slate-600 text-[11px] font-medium"
                    >
                      As regiões marcadas com ▲ são da mesma família e podem ser somadas
                    </text>
                  )}
                </>
              )}

              <text
                x={originX + totalW / 2}
                y={showProducts ? footerY + 18 : footerY + 2}
                textAnchor="middle"
                className="fill-slate-400 text-[10.5px]"
              >
                Esquema em escala proporcional (x &gt; 0)
              </text>
            </svg>
          );
        })()}

        {diagram.type === 'missing-side-area' && (() => {
          const splitRatio = diagram.splitRatio ?? 0.6;
          const splitX = Math.round(126 + 274 * Math.min(0.8, Math.max(0.2, splitRatio)));

          return (
            <svg
              viewBox="0 0 460 206"
              role="img"
              aria-label={diagram.caption}
              className="w-full max-w-lg mx-auto h-auto select-none"
            >
              <rect
                x="126"
                y="52"
                width="274"
                height="104"
                rx="4"
                fill="#FFFFFF"
                stroke="#1B4F72"
                strokeWidth="2.5"
              />

              {/* Optional Level 2 partition line */}
              {showVisualSupport && (
                <line
                  x1={splitX}
                  y1="52"
                  x2={splitX}
                  y2="156"
                  stroke="#2874A6"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
              )}

              {/* Known left side */}
              <text
                x="112"
                y="109"
                textAnchor="end"
                className="fill-[#1B4F72] font-mono text-[15px] font-bold"
              >
                {diagram.knownSide}
              </text>

              {/* Unknown top side */}
              <text
                x="263"
                y="35"
                textAnchor="middle"
                className="fill-amber-800 font-mono text-[15px] font-bold"
              >
                {showVisualSupport ? `Comprimento = ${diagram.firstStepHint}` : 'Comprimento = ?'}
              </text>

              {/* Area inside */}
              <text
                x="263"
                y="98"
                textAnchor="middle"
                className="fill-slate-500 text-[12px] font-medium"
              >
                Área total
              </text>
              <text
                x="263"
                y="120"
                textAnchor="middle"
                className="fill-slate-900 font-mono text-[15px] font-bold"
              >
                {diagram.totalArea}
              </text>

              <text
                x="263"
                y="177"
                textAnchor="middle"
                className="fill-slate-500 text-[11px]"
              >
                Relação geométrica: Área = Largura · Comprimento → Comprimento = Área ÷ Largura
              </text>
              <text
                x="263"
                y="194"
                textAnchor="middle"
                className="fill-slate-400 text-[10.5px]"
              >
                (Esquema ilustrativo fora de escala exata)
              </text>
            </svg>
          );
        })()}
      </div>
    </figure>
  );
}
