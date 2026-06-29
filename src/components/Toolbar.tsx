import { useId, useState } from 'react';

interface ToolbarProps {
  onRefresh: () => void;
  loading: boolean;
  fieldsLoaded: number;
}

const batchSizes = [100, 250, 1000, 5000] as const;

export default function Toolbar({ onRefresh, loading, fieldsLoaded }: ToolbarProps) {
  const [batchSize, setBatchSize] = useState<number>(1000);
  const batchSelectId = useId();
  const rowsLoadedValue = fieldsLoaded.toLocaleString();

  return (
    <section aria-label="Dashboard toolbar" className="toolbar-card">
      <div className="toolbar-group">
        <label htmlFor={batchSelectId} className="toolbar-label">
          Batch size
        </label>
        <div className="toolbar-select-wrap">
          <select
            id={batchSelectId}
            value={batchSize}
            onChange={(event) => setBatchSize(Number(event.target.value))}
            className="toolbar-select"
          >
            {batchSizes.map((size) => (
              <option key={size} value={size}>
                {size.toLocaleString()}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="toolbar-button"
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
        <span className="status-pill status-pill-info">
          {loading ? 'Loading snapshot' : 'Snapshot ready'}
        </span>
        <span className="status-pill status-pill-neutral">
          {batchSize.toLocaleString()} batch
        </span>
        <span className="status-pill status-pill-neutral">
          {fieldsLoaded.toLocaleString()} fields loaded
        </span>
      </div>
      <div className="toolbar-group toolbar-group-right">
        <span className="toolbar-rows">{rowsLoadedValue} rows loaded</span>
      </div>
    </section>
  );
}
