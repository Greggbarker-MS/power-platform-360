import type { ReactNode } from 'react';
import type { ReportData } from '../services/dataService';

type Summary = ReportData['summary'];

export interface StatCardsProps {
  summary: Summary;
}

interface CardConfig {
  key: string;
  label: string;
  value: number;
  subtitle: string;
  color: string;
  icon: ReactNode;
}

const numberFormatter = new Intl.NumberFormat('en-US');

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="stat-card-icon-svg">
      {children}
    </svg>
  );
}

function createCards(summary: Summary): CardConfig[] {
  const totalResources = summary.total_resources || 1;
  const shareOfTotal = (value: number) => `${((value / totalResources) * 100).toFixed(1)}% of total`;

  return [
    {
      key: 'total_resources',
      label: 'Total Resources',
      value: summary.total_resources,
      subtitle: `Across ${summary.tenant_name}`,
      color: '#2563eb',
      icon: (
        <Icon>
          <rect x="4" y="4" width="6" height="6" rx="1.5" />
          <rect x="14" y="4" width="6" height="6" rx="1.5" />
          <rect x="4" y="14" width="6" height="6" rx="1.5" />
          <rect x="14" y="14" width="6" height="6" rx="1.5" />
        </Icon>
      ),
    },
    {
      key: 'apps',
      label: 'Apps',
      value: summary.apps,
      subtitle: shareOfTotal(summary.apps),
      color: '#7c3aed',
      icon: (
        <Icon>
          <rect x="4" y="5" width="16" height="14" rx="2.5" />
          <path d="M8 10h8M8 14h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </Icon>
      ),
    },
    {
      key: 'flows',
      label: 'Flows',
      value: summary.flows,
      subtitle: shareOfTotal(summary.flows),
      color: '#2563eb',
      icon: (
        <Icon>
          <path d="M7 7h5l-2.5 3H17l-5 7 1.5-4H7z" />
        </Icon>
      ),
    },
    {
      key: 'agents',
      label: 'Agents',
      value: summary.agents,
      subtitle: shareOfTotal(summary.agents),
      color: '#14b8a6',
      icon: (
        <Icon>
          <rect x="6" y="6" width="12" height="10" rx="3" />
          <circle cx="10" cy="11" r="1.2" />
          <circle cx="14" cy="11" r="1.2" />
          <path d="M9 16h6v2H9zM12 4v2M6 12H4m16 0h-2" />
        </Icon>
      ),
    },
    {
      key: 'environments',
      label: 'Environments',
      value: summary.environments,
      subtitle: 'Active environments',
      color: '#4f46e5',
      icon: (
        <Icon>
          <path d="M12 4 5 8v4c0 4.2 2.7 6.7 7 8 4.3-1.3 7-3.8 7-8V8z" />
        </Icon>
      ),
    },
    {
      key: 'environment_groups',
      label: 'Env Groups',
      value: summary.environment_groups,
      subtitle: 'Governed environment groups',
      color: '#16a34a',
      icon: (
        <Icon>
          <rect x="4" y="6" width="7" height="5" rx="1.5" />
          <rect x="13" y="6" width="7" height="5" rx="1.5" />
          <rect x="8.5" y="13" width="7" height="5" rx="1.5" />
          <path d="M8 11v2m8-2v2M12 9v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </Icon>
      ),
    },
    {
      key: 'makers',
      label: 'Makers',
      value: summary.makers,
      subtitle: 'Distinct resource owners',
      color: '#f59e0b',
      icon: (
        <Icon>
          <circle cx="12" cy="8" r="3.2" />
          <path d="M6 19c.8-3 3.1-4.6 6-4.6s5.2 1.6 6 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </Icon>
      ),
    },
    {
      key: 'orphaned',
      label: 'Orphaned',
      value: summary.orphaned,
      subtitle: 'Resources needing ownership review',
      color: '#06b6d4',
      icon: (
        <Icon>
          <path d="M12 4 3.5 19h17z" />
          <path d="M12 9v4m0 3h.01" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </Icon>
      ),
    },
    {
      key: 'quarantined',
      label: 'Quarantined',
      value: summary.quarantined,
      subtitle: 'Items pending remediation',
      color: '#f97316',
      icon: (
        <Icon>
          <path d="M12 3 5 6v6c0 4.2 2.4 6.8 7 9 4.6-2.2 7-4.8 7-9V6z" />
          <path d="M9 9l6 6M15 9l-6 6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </Icon>
      ),
    },
  ];
}

export function StatCards({ summary }: StatCardsProps) {
  const cards = createCards(summary);

  return (
    <section className="stat-grid" aria-label="Summary metrics">
      {cards.map((card) => (
        <article key={card.key} className="stat-card" style={{ borderTopColor: card.color }}>
          <div className="stat-card-header">
            <span
              className="stat-card-icon"
              style={{
                backgroundColor: `${card.color}18`,
                color: card.color,
              }}
            >
              {card.icon}
            </span>
            <span className="stat-card-label">{card.label}</span>
          </div>
          <div className="stat-card-value">{formatNumber(card.value)}</div>
          <div className="stat-card-subtitle">{card.subtitle}</div>
        </article>
      ))}
    </section>
  );
}

export default StatCards;
