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
        {diagram.type === 'polygon-perimeter' && (
          <svg
            viewBox="0 0 460 216"
            role="img"
            aria-label={diagram.caption}
            className="w-full max-w-lg mx-auto h-auto select-none"
          >
            {/* Filled plot body */}
            <polygon
              points="135,50 325,50 355,162 105,162"
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <text
              x="230"
              y="111"
              textAnchor="middle"
              className="fill-slate-400 text-[12px] font-medium"
            >
              Perímetro = soma dos 4 lados
            </text>

            {/* Individual sides so Level 2 can highlight families cleanly */}
            {diagram.sides.map((side) => {
              const color = showVisualSupport
                ? FAMILY_STROKE[side.familyIndex % FAMILY_STROKE.length]
                : '#1B4F72';
              const mark = showVisualSupport
                ? `${FAMILY_MARK[side.familyIndex % FAMILY_MARK.length]} `
                : '';

              if (side.position === 'top') {
                return (
                  <g key="top">
                    <line
                      x1="135"
                      y1="50"
                      x2="325"
                      y2="50"
                      stroke={color}
                      strokeWidth={showVisualSupport ? '3.5' : '2.5'}
                      strokeLinecap="round"
                    />
                    <text
                      x="230"
                      y="33"
                      textAnchor="middle"
                      fill={color}
                      className="font-mono text-[14px] font-semibold"
                    >
                      {mark}
                      {side.label}
                    </text>
                  </g>
                );
              }
              if (side.position === 'right') {
                return (
                  <g key="right">
                    <line
                      x1="325"
                      y1="50"
                      x2="355"
                      y2="162"
                      stroke={color}
                      strokeWidth={showVisualSupport ? '3.5' : '2.5'}
                      strokeLinecap="round"
                    />
                    <text
                      x="352"
                      y="110"
                      textAnchor="start"
                      fill={color}
                      className="font-mono text-[14px] font-semibold"
                    >
                      {mark}
                      {side.label}
                    </text>
                  </g>
                );
              }
              if (side.position === 'bottom') {
                return (
                  <g key="bottom">
                    <line
                      x1="355"
                      y1="162"
                      x2="105"
                      y2="162"
                      stroke={color}
                      strokeWidth={showVisualSupport ? '3.5' : '2.5'}
                      strokeLinecap="round"
                    />
                    <text
                      x="230"
                      y="190"
                      textAnchor="middle"
                      fill={color}
                      className="font-mono text-[14px] font-semibold"
                    >
                      {mark}
                      {side.label}
                    </text>
                  </g>
                );
              }
              return (
                <g key="left">
                  <line
                    x1="105"
                    y1="162"
                    x2="135"
                    y2="50"
                    stroke={color}
                    strokeWidth={showVisualSupport ? '3.5' : '2.5'}
                    strokeLinecap="round"
                  />
                  <text
                    x="108"
                    y="110"
                    textAnchor="end"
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
            {[
              [135, 50],
              [325, 50],
              [355, 162],
              [105, 162],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="3.5" fill="#1B4F72" />
            ))}
          </svg>
        )}

        {diagram.type === 'two-plots-compare' && (
          <svg
            viewBox="0 0 480 185"
            role="img"
            aria-label={diagram.caption}
            className="w-full max-w-lg mx-auto h-auto select-none"
          >
            {/* Plot A */}
            <rect
              x="20"
              y="34"
              width="186"
              height="108"
              rx="8"
              fill="#FFFFFF"
              stroke="#1B4F72"
              strokeWidth="2.5"
            />
            <text
              x="113"
              y="68"
              textAnchor="middle"
              className="fill-slate-500 text-[12px] font-semibold"
            >
              {diagram.labelA}
            </text>
            <text
              x="113"
              y="102"
              textAnchor="middle"
              className="fill-[#1B4F72] font-mono text-[14px] font-bold"
            >
              {diagram.exprA}
            </text>

            {/* Operation symbol */}
            <circle
              cx="240"
              cy="88"
              r="18"
              fill={showVisualSupport && diagram.operation === '-' ? '#FEF3C7' : '#EBF5FB'}
              stroke={showVisualSupport && diagram.operation === '-' ? '#B45309' : '#1B4F72'}
              strokeWidth="2"
            />
            <text
              x="240"
              y="94"
              textAnchor="middle"
              fill={showVisualSupport && diagram.operation === '-' ? '#92400E' : '#1B4F72'}
              className="font-mono text-[20px] font-bold"
            >
              {diagram.operation === '-' ? '−' : '+'}
            </text>

            {/* Plot B */}
            <rect
              x="274"
              y="34"
              width="186"
              height="108"
              rx="8"
              fill={showVisualSupport && diagram.operation === '-' ? '#FFFBEB' : '#FFFFFF'}
              stroke={showVisualSupport && diagram.operation === '-' ? '#B45309' : '#2874A6'}
              strokeWidth="2.5"
              strokeDasharray={showVisualSupport && diagram.operation === '-' ? '6 4' : undefined}
            />
            <text
              x="367"
              y="68"
              textAnchor="middle"
              className="fill-slate-500 text-[12px] font-semibold"
            >
              {diagram.labelB}
            </text>
            <text
              x="367"
              y="102"
              textAnchor="middle"
              className="fill-slate-900 font-mono text-[14px] font-bold"
            >
              {diagram.exprB}
            </text>

            {showVisualSupport && diagram.operation === '-' && (
              <text
                x="367"
                y="165"
                textAnchor="middle"
                className="fill-amber-800 text-[11px] font-semibold"
              >
                Atenção: o sinal (−) inverte todos os termos deste bloco
              </text>
            )}
          </svg>
        )}

        {diagram.type === 'area-model' && (() => {
          const showSplit = showVisualSupport || solved;
          const showProducts = (showVisualSupport && hintStage >= 1) || solved;

          return (
            <svg
              viewBox="0 0 460 232"
              role="img"
              aria-label={diagram.caption}
              className="w-full max-w-lg mx-auto h-auto select-none"
            >
              {!showSplit ? (
                <>
                  {/* Clean unsplit rectangle (zero spoiler / Level 3 autonomous) */}
                  <rect
                    x="118"
                    y="52"
                    width="284"
                    height="144"
                    rx="4"
                    fill="#FFFFFF"
                    stroke="#1B4F72"
                    strokeWidth="2.5"
                  />
                  {/* Top total dimension */}
                  <text
                    x="260"
                    y="35"
                    textAnchor="middle"
                    className="fill-[#1B4F72] font-mono text-[15px] font-bold"
                  >
                    {diagram.widthParts[0]} + {diagram.widthParts[1]}
                  </text>
                  {/* Left total dimension */}
                  <text
                    x="104"
                    y="129"
                    textAnchor="end"
                    className="fill-[#1B4F72] font-mono text-[15px] font-bold"
                  >
                    {diagram.heightParts[0]} + {diagram.heightParts[1]}
                  </text>
                  <text
                    x="260"
                    y="130"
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
                    x="118"
                    y="52"
                    width="176"
                    height="88"
                    fill={showProducts ? '#EBF5FB' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Top-right cell (degree 1) */}
                  <rect
                    x="294"
                    y="52"
                    width="108"
                    height="88"
                    fill={showProducts ? '#ECFDF5' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Bottom-left cell (degree 1) */}
                  <rect
                    x="118"
                    y="140"
                    width="176"
                    height="56"
                    fill={showProducts ? '#ECFDF5' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />
                  {/* Bottom-right cell (constant) */}
                  <rect
                    x="294"
                    y="140"
                    width="108"
                    height="56"
                    fill={showProducts ? '#FFFBEB' : '#FFFFFF'}
                    stroke="#1B4F72"
                    strokeWidth="2"
                  />

                  {/* Partition dimension headers */}
                  <text
                    x="206"
                    y="35"
                    textAnchor="middle"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    {diagram.widthParts[0]}
                  </text>
                  <text
                    x="348"
                    y="35"
                    textAnchor="middle"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    + {diagram.widthParts[1]}
                  </text>
                  <text
                    x="104"
                    y="101"
                    textAnchor="end"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    {diagram.heightParts[0]}
                  </text>
                  <text
                    x="104"
                    y="173"
                    textAnchor="end"
                    className="fill-[#1B4F72] font-mono text-[14px] font-bold"
                  >
                    + {diagram.heightParts[1]}
                  </text>

                  {/* Cell contents */}
                  <text
                    x="206"
                    y="101"
                    textAnchor="middle"
                    className="fill-[#154360] font-mono text-[14px] font-semibold"
                  >
                    {showProducts
                      ? `● ${diagram.cellProducts[0][0]}`
                      : diagram.cellExpressions[0][0]}
                  </text>
                  <text
                    x="348"
                    y="101"
                    textAnchor="middle"
                    className="fill-emerald-900 font-mono text-[14px] font-semibold"
                  >
                    {showProducts
                      ? `▲ ${diagram.cellProducts[0][1]}`
                      : diagram.cellExpressions[0][1]}
                  </text>
                  <text
                    x="206"
                    y="173"
                    textAnchor="middle"
                    className="fill-emerald-900 font-mono text-[14px] font-semibold"
                  >
                    {showProducts
                      ? `▲ ${diagram.cellProducts[1][0]}`
                      : diagram.cellExpressions[1][0]}
                  </text>
                  <text
                    x="348"
                    y="173"
                    textAnchor="middle"
                    className="fill-amber-900 font-mono text-[14px] font-semibold"
                  >
                    {showProducts
                      ? `■ ${diagram.cellProducts[1][1]}`
                      : diagram.cellExpressions[1][1]}
                  </text>

                  {showProducts && (
                    <text
                      x="260"
                      y="220"
                      textAnchor="middle"
                      className="fill-slate-600 text-[11px] font-medium"
                    >
                      As regiões marcadas com ▲ são da mesma família e podem ser somadas
                    </text>
                  )}
                </>
              )}
            </svg>
          );
        })()}

        {diagram.type === 'missing-side-area' && (
          <svg
            viewBox="0 0 460 192"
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
                x1="286"
                y1="52"
                x2="286"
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
              y="179"
              textAnchor="middle"
              className="fill-slate-500 text-[11px]"
            >
              Relação geométrica: Área = Largura · Comprimento → Comprimento = Área ÷ Largura
            </text>
          </svg>
        )}
      </div>
    </figure>
  );
}
