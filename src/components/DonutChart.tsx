const numberFormatter = new Intl.NumberFormat('en-US');

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel?: string;
  centerValue?: string | number;
  size?: number;
  strokeWidth?: number;
}

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 220,
  strokeWidth = 24,
}: DonutChartProps) {
  const normalizedSegments = segments.filter((segment) => segment.value >= 0);
  const total = normalizedSegments.reduce((sum, segment) => sum + segment.value, 0);
  const safeTotal = total > 0 ? total : 1;
  const radius = size / 2 - strokeWidth / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-chart">
      <div className="donut-chart-visual">
        <svg
          className="donut-chart-svg"
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={centerLabel ? `${centerLabel} donut chart` : 'Donut chart'}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.18)"
            strokeWidth={strokeWidth}
          />
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {normalizedSegments.map((segment) => {
              const percentage = total > 0 ? segment.value / total : 0;
              const dash = percentage * circumference;
              const circleOffset = -offset;
              offset += dash;

              return (
                <circle
                  key={`${segment.label}-${segment.color}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${Math.max(circumference - dash, 0)}`}
                  strokeDashoffset={circleOffset}
                  strokeLinecap={dash > 0 ? 'round' : 'butt'}
                />
              );
            })}
          </g>
          <g className="donut-chart-center">
            {centerLabel ? (
              <text x="50%" y="47%" textAnchor="middle" className="donut-chart-center-label">
                {centerLabel}
              </text>
            ) : null}
            {centerValue !== undefined ? (
              <text x="50%" y="58%" textAnchor="middle" className="donut-chart-center-value">
                {typeof centerValue === 'number' ? formatNumber(centerValue) : centerValue}
              </text>
            ) : null}
          </g>
        </svg>
      </div>

      <div className="donut-chart-legend" aria-label="Chart legend">
        {normalizedSegments.map((segment) => {
          const percentage = (segment.value / safeTotal) * 100;

          return (
            <div key={`${segment.label}-${segment.color}`} className="legend-item">
              <div className="legend-item-primary">
                <span className="legend-dot" style={{ backgroundColor: segment.color }} />
                <span className="legend-label">{segment.label}</span>
              </div>
              <div className="legend-item-values">
                <span className="legend-value">{formatNumber(segment.value)}</span>
                <span className="legend-percent">{formatPercent(percentage)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DonutChart;
