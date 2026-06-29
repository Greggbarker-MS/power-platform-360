import type { ReportData } from '../services/dataService';

interface RawJsonProps {
  data: ReportData;
}

export default function RawJson({ data }: RawJsonProps) {
  return (
    <details className="raw-json">
      <summary>Raw JSON snapshot</summary>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
}
