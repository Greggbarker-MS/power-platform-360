const numberFormatter = new Intl.NumberFormat('en-US');

export interface BarChartItem {
  label: string;
  value: number;
  color?: string;
  hint?: string;
}

export interface BarChartProps {
  items: BarChartItem[];
  maxItems?: number;
}

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function BarChart({ items, maxItems }: BarChartProps) {
  const visibleItems = typeof maxItems === 'number' ? items.slice(0, maxItems) : items;
  const maxValue = Math.max(...visibleItems.map((item) => item.value), 0);

  return (
    <div className="bar-chart" role="list" aria-label="Horizontal bar chart">
      {visibleItems.map((item) => {
        const width = maxValue > 0 ? (item.value / maxValue) * 100 : 0;

        return (
          <div key={`${item.label}-${item.value}`} className="bar-chart-row" role="listitem">
            <div className="bar-chart-row-header">
              <div className="bar-chart-label-group">
                <span className="bar-chart-label" title={item.label}>
                  {item.label}
                </span>
                {item.hint ? <span className="bar-chart-hint">{item.hint}</span> : null}
              </div>
              <span className="bar-chart-value">{formatNumber(item.value)}</span>
            </div>
            <div className="bar-chart-track" aria-hidden="true">
              <div
                className="bar-chart-fill"
                style={{
                  width: `${width}%`,
                  background: item.color ?? 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default BarChart;
