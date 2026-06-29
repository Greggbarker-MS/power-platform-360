import type { ReactNode } from 'react';
import type { ReportData } from '../services/dataService';
import BarChart, { type BarChartItem } from './BarChart';
import DonutChart, { type DonutSegment } from './DonutChart';

export interface PanelsProps {
  data: ReportData;
}

const compositionColorMap: Record<string, string> = {
  apps: '#7c3aed',
  flows: '#2563eb',
  agents: '#14b8a6',
};
const statusColors: Record<string, string> = {
  activated: '#16a34a',
  deactivated: '#dc2626',
  suspended: '#f59e0b',
  unknown: '#94a3b8',
};
const environmentTypeColors = ['#0f766e', '#2563eb', '#f97316', '#8b5cf6', '#64748b'];
const premiumColors = ['#d4a017', '#94a3b8'];

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

function titleCase(value: string): string {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? '');
  return initials.join('') || '?';
}

function getAvatarColor(index: number): string {
  const colors = ['#2563eb', '#7c3aed', '#0f766e', '#ea580c', '#dc2626', '#0891b2'];
  return colors[index % colors.length];
}

function AdoptionChart({ data }: { data: ReportData['adoptionOverTime'] }) {
  const width = 640;
  const height = 240;
  const margin = { top: 18, right: 20, bottom: 36, left: 16 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const barSeries = data.new_resource_counts;
  const lineSeries = data.cumulative_counts;
  const maxValue = Math.max(...barSeries, ...lineSeries, 0);
  const barWidth = innerWidth / Math.max(data.years.length, 1) * 0.55;

  const pointCoordinates = data.years.map((year, index) => {
    const x =
      margin.left + (innerWidth / Math.max(data.years.length, 1)) * index + innerWidth / Math.max(data.years.length, 1) / 2;
    const y = margin.top + innerHeight - ((lineSeries[index] ?? 0) / Math.max(maxValue, 1)) * innerHeight;
    return { year, x, y };
  });
  const linePoints = pointCoordinates.map(({ x, y }) => `${x},${y}`);
  const areaPoints = [
    `${pointCoordinates[0]?.x ?? margin.left},${margin.top + innerHeight}`,
    ...linePoints,
    `${pointCoordinates.at(-1)?.x ?? width - margin.right},${margin.top + innerHeight}`,
  ].join(' ');

  return (
    <div className="trend-chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="trend-chart-svg" role="img" aria-label="Adoption over time">
        <defs>
          <linearGradient id="adoption-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(124, 58, 237, 0.28)" />
            <stop offset="100%" stopColor="rgba(124, 58, 237, 0.02)" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = margin.top + innerHeight - innerHeight * step;
          return <line key={step} x1={margin.left} y1={y} x2={width - margin.right} y2={y} className="trend-grid-line" />;
        })}

        {data.years.map((year, index) => {
          const columnWidth = innerWidth / Math.max(data.years.length, 1);
          const x = margin.left + columnWidth * index + (columnWidth - barWidth) / 2;
          const barHeight = ((barSeries[index] ?? 0) / Math.max(maxValue, 1)) * innerHeight;
          const y = margin.top + innerHeight - barHeight;
          const pointX = margin.left + columnWidth * index + columnWidth / 2;

          return (
            <g key={year}>
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="10" className="trend-bar" />
              <text x={pointX} y={height - 10} textAnchor="middle" className="trend-axis-label">
                {year}
              </text>
              <text x={pointX} y={Math.max(y - 8, margin.top + 10)} textAnchor="middle" className="trend-value-label">
                {formatNumber(barSeries[index] ?? 0)}
              </text>
            </g>
          );
        })}

        {pointCoordinates.length > 1 ? <polygon points={areaPoints} className="trend-area" /> : null}
        <polyline points={linePoints.join(' ')} className="trend-line" />
        {pointCoordinates.map(({ year, x, y }, index) => {
          return (
            <g key={`${year}-line`}>
              <circle cx={x} cy={y} r="5" className="trend-line-point" />
              <text x={x} y={y - 12} textAnchor="middle" className="trend-line-label">
                {formatNumber(lineSeries[index] ?? 0)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="trend-chart-legend">
        <span className="legend-badge">
          <span className="legend-bar-chip" />
          New resources
        </span>
        <span className="legend-badge">
          <span className="legend-line-chip" />
          Cumulative resources
        </span>
      </div>
    </div>
  );
}

function TopMakers({ makers }: { makers: ReportData['topMakers'] }) {
  const maxValue = Math.max(...makers.map((maker) => maker.resource_count), 0);

  return (
    <div className="makers-list" role="list" aria-label="Top makers">
      {makers.map((maker, index) => {
        const fillWidth = maxValue > 0 ? (maker.resource_count / maxValue) * 100 : 0;
        const avatarColor = getAvatarColor(index);

        return (
          <div key={`${maker.name}-${maker.subtitle}-${index}`} className="maker-row" role="listitem">
            <div className="maker-row-main">
              <span className="maker-avatar" style={{ backgroundColor: avatarColor }}>
                {getInitials(maker.name)}
              </span>
              <div className="maker-copy">
                <div className="maker-name-row">
                  <span className="maker-name">{maker.name}</span>
                  <span className="maker-value">{formatNumber(maker.resource_count)}</span>
                </div>
                <div className="maker-subtitle" title={maker.subtitle}>
                  {maker.subtitle}
                </div>
                <div className="maker-bar-track" aria-hidden="true">
                  <div className="maker-bar-fill" style={{ width: `${fillWidth}%`, backgroundColor: avatarColor }} />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Panel({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <section className="dashboard-panel">
      <div className="panel-header">
        <span className="panel-eyebrow">{eyebrow}</span>
        <h3 className="panel-title">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export function Panels({ data }: PanelsProps) {
  const resourceComposition: DonutSegment[] = data.resourceComposition.labels.map((label, index) => ({
    label,
    value: data.resourceComposition.counts[index] ?? 0,
    color: compositionColorMap[label.toLowerCase()] ?? ['#7c3aed', '#2563eb', '#14b8a6'][index % 3],
  }));

  const flowStatus: DonutSegment[] = data.flowStatus.map((item) => ({
    label: titleCase(item.status),
    value: item.count,
    color: statusColors[item.status] ?? '#64748b',
  }));

  const topEnvironmentItems: BarChartItem[] = data.topEnvironments.map((item, index) => ({
    label: item.name,
    value: item.total_resources,
    color: index % 2 === 0 ? 'linear-gradient(90deg, #2563eb 0%, #38bdf8 100%)' : 'linear-gradient(90deg, #7c3aed 0%, #a78bfa 100%)',
  }));

  const topConnectorItems: BarChartItem[] = data.topConnectors.map((item, index) => ({
    label: titleCase(item.name.replace(/^shared_/, '').replace(/_/g, ' ')),
    value: item.usage_count,
    color: index % 2 === 0 ? 'linear-gradient(90deg, #0f766e 0%, #2dd4bf 100%)' : 'linear-gradient(90deg, #ea580c 0%, #fb923c 100%)',
    hint: item.name,
  }));

  const environmentsByType: DonutSegment[] = data.environmentsByType.map((item, index) => ({
    label: item.type,
    value: item.count,
    color: environmentTypeColors[index % environmentTypeColors.length],
  }));

  const premiumVsStandard: DonutSegment[] = [
    { label: 'Premium', value: data.premiumVsStandard.premium_count, color: premiumColors[0] },
    { label: 'Standard', value: data.premiumVsStandard.standard_count, color: premiumColors[1] },
  ];

  return (
    <section className="panel-grid" aria-label="Dashboard insights">
      <Panel title="Resource Composition" eyebrow="Portfolio mix">
        <DonutChart
          segments={resourceComposition}
          centerLabel="Resources"
          centerValue={data.summary.total_resources}
        />
      </Panel>

      <Panel title="Adoption Over Time" eyebrow="Growth trend">
        <AdoptionChart data={data.adoptionOverTime} />
      </Panel>

      <Panel title="Top Makers" eyebrow="Ownership">
        <TopMakers makers={data.topMakers} />
      </Panel>

      <Panel title="Flow Status" eyebrow="Automation health">
        <DonutChart
          segments={flowStatus}
          centerLabel="Flows"
          centerValue={data.summary.flows}
        />
      </Panel>

      <Panel title="Top Environments" eyebrow="By resource volume">
        <BarChart items={topEnvironmentItems} maxItems={6} />
      </Panel>

      <Panel title="Top Connectors" eyebrow="Most used connectors">
        <BarChart items={topConnectorItems} maxItems={6} />
      </Panel>

      <Panel title="Environments by Type" eyebrow="Environment footprint">
        <DonutChart
          segments={environmentsByType}
          centerLabel="Environments"
          centerValue={data.summary.environments}
        />
      </Panel>

      <Panel title="Premium vs Standard" eyebrow="Connector split">
        <DonutChart
          segments={premiumVsStandard}
          centerLabel="Connector usage"
          centerValue={data.premiumVsStandard.premium_count + data.premiumVsStandard.standard_count}
        />
      </Panel>
    </section>
  );
}

export default Panels;
