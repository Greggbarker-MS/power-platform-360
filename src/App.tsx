import Header from './components/Header';
import Panels from './components/Panels';
import RawJson from './components/RawJson';
import StatCards from './components/StatCards';
import Toolbar from './components/Toolbar';
import { useReportData } from './services/dataService';

function LoadingState() {
  return (
    <div className="dashboard-state">
      <div role="status" aria-live="polite" className="dashboard-state-card">
        <svg aria-hidden="true" viewBox="0 0 50 50" width="40" height="40" className="dashboard-spinner">
          <circle cx="25" cy="25" r="20" fill="none" stroke="#dbeafe" strokeWidth="6" />
          <path
            d="M25 5a20 20 0 0 1 20 20"
            fill="none"
            stroke="#2563eb"
            strokeLinecap="round"
            strokeWidth="6"
          >
            <animateTransform
              attributeName="transform"
              attributeType="XML"
              type="rotate"
              from="0 25 25"
              to="360 25 25"
              dur="0.8s"
              repeatCount="indefinite"
            />
          </path>
        </svg>
        <h1 className="dashboard-state-title">Loading dashboard snapshot</h1>
        <p className="dashboard-state-text">Fetching the latest Power Platform 360 report data.</p>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="dashboard-state">
      <div role="alert" className="dashboard-state-card">
        <h1 className="dashboard-state-title">Unable to load the dashboard</h1>
        <p className="dashboard-state-text">{message}</p>
      </div>
    </div>
  );
}

export default function App() {
  const { data, loading, error, refresh } = useReportData();

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!data) {
    return <ErrorState message="No report data was returned for this dashboard." />;
  }

  return (
    <main className="dashboard-shell">
      <Header tenantName={data.summary.tenant_name} updatedAt={data.generatedAt} />
      <Toolbar onRefresh={refresh} loading={loading} fieldsLoaded={data.metadata?.fields_loaded ?? 0} />
      <section className="filter-bar" aria-label="Filter bar">
        <span className="status-pill">Filters</span>
      </section>
      <StatCards summary={data.summary} />
      <Panels data={data} />
      <RawJson data={data} />
    </main>
  );
}
