import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAccessToken } from './authService';

export interface ReportData {
  generatedAt: string;
  commandName: string;
  summary: {
    tenant_name: string;
    total_resources: number;
    apps: number;
    flows: number;
    agents: number;
    environments: number;
    environment_groups: number;
    connectors: number;
    makers: number;
    orphaned: number;
    quarantined: number;
    all_resources: number;
    all_info: number;
  };
  resourceComposition: {
    labels: string[];
    counts: number[];
    percentages: number[];
  };
  adoptionOverTime: {
    years: number[];
    new_resource_counts: number[];
    cumulative_counts: number[];
  };
  topMakers: Array<{ name: string; resource_count: number; subtitle: string }>;
  flowStatus: Array<{ status: string; count: number; percentage: number }>;
  topEnvironments: Array<{ name: string; total_resources: number }>;
  topConnectors: Array<{ name: string; usage_count: number }>;
  environmentsByType: Array<{ type: string; count: number; percentage: number }>;
  premiumVsStandard: {
    premium_count: number;
    standard_count: number;
    premium_percentage: number;
    standard_percentage: number;
  };
  metadata?: { fields_loaded: number };
}

export interface DataProvider {
  loadData(): Promise<ReportData>;
  refresh(): Promise<ReportData>;
}

async function fetchReportData(url: string): Promise<ReportData> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to load report data (${response.status} ${response.statusText})`);
  }

  return (await response.json()) as ReportData;
}

export class StaticDataProvider implements DataProvider {
  async loadData(): Promise<ReportData> {
    return fetchReportData('/report-data.json');
  }

  async refresh(): Promise<ReportData> {
    return fetchReportData(`/report-data.json?ts=${Date.now()}`);
  }
}

export class FunctionDataProvider implements DataProvider {
  private readonly endpoint: string;

  constructor(endpoint = 'https://pp360-refresh-func.azurewebsites.net/api/refreshData') {
    this.endpoint = endpoint;
  }

  async loadData(): Promise<ReportData> {
    // Load from static bundle initially (fast startup)
    return fetchReportData('/report-data.json');
  }

  async refresh(): Promise<ReportData> {
    const token = await getAccessToken();

    const response = await fetch(this.endpoint, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Azure Function refresh failed (${response.status})`);
    }

    return (await response.json()) as ReportData;
  }
}

export function createDataProvider(): DataProvider {
  return new FunctionDataProvider();
}

export function useReportData(): {
  data: ReportData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
} {
  const provider = useMemo(() => createDataProvider(), []);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (useRefresh: boolean) => {
      setLoading(true);
      setError(null);

      try {
        const nextData = useRefresh ? await provider.refresh() : await provider.loadData();
        setData(nextData);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load report data');
      } finally {
        setLoading(false);
      }
    },
    [provider],
  );

  useEffect(() => {
    let cancelled = false;

    provider.loadData().then(
      (result) => { if (!cancelled) { setData(result); setLoading(false); } },
      (err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false); } },
    );

    return () => { cancelled = true; };
  }, [provider]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return { data, loading, error, refresh };
}
