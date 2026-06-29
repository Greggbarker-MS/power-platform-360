interface HeaderProps {
  tenantName: string;
  updatedAt?: string;
}

function formatTimestamp(value?: string): string {
  if (!value) {
    return 'Updated time unavailable';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return `Updated ${value}`;
  }

  return `Updated ${new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)}`;
}

function getInitials(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'PP';
}

function PowerPlatformMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="30" height="30">
      <path
        d="M11 9.5C11 7.57 13.17 6.43 14.77 7.55L30.85 18.74C32.29 19.74 32.29 21.86 30.85 22.86L14.77 34.05C13.17 35.17 11 34.03 11 32.1V9.5Z"
        fill="#7C3AED"
      />
      <path
        d="M23.5 24.03C22.19 23.12 22.19 21.18 23.5 20.27L32.46 14.03C34.05 12.92 36.22 14.05 36.22 15.98V28.32C36.22 30.26 34.05 31.39 32.46 30.27L23.5 24.03Z"
        fill="#2563EB"
      />
      <path
        d="M23.5 27.74C22.19 26.83 22.19 24.89 23.5 23.98L32.46 17.74C34.05 16.63 36.22 17.76 36.22 19.69V32.03C36.22 33.97 34.05 35.1 32.46 33.98L23.5 27.74Z"
        fill="#14B8A6"
      />
    </svg>
  );
}

export default function Header({ tenantName, updatedAt }: HeaderProps) {
  const initials = getInitials(tenantName);

  return (
    <header className="dashboard-header-card">
      <div className="dashboard-header-left">
        <div className="dashboard-logo">
          <PowerPlatformMark />
        </div>
        <div className="dashboard-heading">
          <h1 className="dashboard-title">Power Platform 360</h1>
          <p className="dashboard-subtitle">Tenant inventory explorer</p>
        </div>
      </div>
      <div className="profile-pill">
        <span className="profile-pill-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="profile-pill-copy">
          <div className="profile-pill-title">{tenantName}</div>
          <div className="profile-pill-meta">{formatTimestamp(updatedAt)}</div>
        </div>
      </div>
    </header>
  );
}
