import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';

const BAP_API = process.env.BAP_API_BASE || 'https://api.bap.microsoft.com';
const POWERAPPS_API = process.env.POWERAPPS_API_BASE || 'https://api.powerapps.com';
const FLOW_API = process.env.FLOW_API_BASE || 'https://api.flow.microsoft.com';

interface BapEnvironment {
  name: string;
  properties: {
    displayName: string;
    environmentType: string;
    isDefault?: boolean;
    states?: { management?: { id?: string } };
  };
}

interface PowerApp {
  name: string;
  properties: {
    displayName: string;
    createdTime: string;
    owner?: { displayName?: string; id?: string };
    environment?: { name?: string };
    connectionReferences?: Record<string, { connectorId?: string }>;
    isManaged?: boolean;
  };
}

interface CloudFlow {
  name: string;
  properties: {
    displayName: string;
    createdTime: string;
    state: string;
    creator?: { objectId?: string; userId?: string; userName?: string };
    environment?: { name?: string };
  };
}

async function fetchJson<T>(url: string, token: string): Promise<T> {
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!resp.ok) {
    throw new Error(`API call failed: ${resp.status} ${resp.statusText} — ${url}`);
  }
  return resp.json() as Promise<T>;
}

async function fetchAllPages<T>(baseUrl: string, token: string): Promise<T[]> {
  const results: T[] = [];
  let url: string | null = baseUrl;
  while (url) {
    const page: { value: T[]; nextLink?: string } = await fetchJson(url, token);
    results.push(...(page.value || []));
    url = page.nextLink || null;
  }
  return results;
}

function getYear(dateStr: string | undefined): number | null {
  if (!dateStr) return null;
  const y = new Date(dateStr).getFullYear();
  return isNaN(y) ? null : y;
}

export async function refreshData(
  request: HttpRequest,
  _context: InvocationContext,
): Promise<HttpResponseInit> {
  // Extract Bearer token from caller (MAAF app passes user's delegated token)
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { status: 401, jsonBody: { error: 'Missing or invalid Authorization header' } };
  }
  const token = authHeader.slice(7);

  try {
    // Fetch data in parallel from Power Platform Admin APIs
    const [environments, apps, flows] = await Promise.all([
      fetchAllPages<BapEnvironment>(
        `${BAP_API}/providers/Microsoft.BusinessAppPlatform/scopes/admin/environments?api-version=2021-04-01&$expand=properties.billingPolicy`,
        token,
      ),
      fetchAllPages<PowerApp>(
        `${POWERAPPS_API}/providers/Microsoft.PowerApps/scopes/admin/apps?api-version=2023-11-01`,
        token,
      ),
      fetchAllPages<CloudFlow>(
        `${FLOW_API}/providers/Microsoft.ProcessSimple/scopes/admin/v2/flows?api-version=2016-11-01`,
        token,
      ),
    ]);

    // Aggregate summary
    const totalApps = apps.length;
    const totalFlows = flows.length;
    const totalAgents = 0; // Agents require separate API — placeholder
    const totalResources = totalApps + totalFlows + totalAgents;

    // Unique makers
    const makerSet = new Set<string>();
    apps.forEach((a) => {
      if (a.properties.owner?.id) makerSet.add(a.properties.owner.id);
    });
    flows.forEach((f) => {
      if (f.properties.creator?.objectId) makerSet.add(f.properties.creator.objectId);
    });

    // Orphaned (no owner)
    const orphanedApps = apps.filter((a) => !a.properties.owner?.id).length;
    const orphanedFlows = flows.filter((f) => !f.properties.creator?.objectId).length;

    // Environment groups (from environments metadata)
    const envGroupSet = new Set<string>();
    environments.forEach((e) => {
      const mgmtId = e.properties.states?.management?.id;
      if (mgmtId) envGroupSet.add(mgmtId);
    });

    // Resource composition
    const resourceComposition = {
      labels: ['Apps', 'Flows', 'Agents'],
      counts: [totalApps, totalFlows, totalAgents],
      percentages: totalResources > 0
        ? [
            Math.round((totalApps / totalResources) * 1000) / 10,
            Math.round((totalFlows / totalResources) * 1000) / 10,
            Math.round((totalAgents / totalResources) * 1000) / 10,
          ]
        : [0, 0, 0],
    };

    // Adoption over time
    const yearCounts: Record<number, number> = {};
    apps.forEach((a) => {
      const y = getYear(a.properties.createdTime);
      if (y) yearCounts[y] = (yearCounts[y] || 0) + 1;
    });
    flows.forEach((f) => {
      const y = getYear(f.properties.createdTime);
      if (y) yearCounts[y] = (yearCounts[y] || 0) + 1;
    });
    const years = Object.keys(yearCounts).map(Number).sort();
    let cumulative = 0;
    const adoptionOverTime = {
      years,
      new_resource_counts: years.map((y) => yearCounts[y]),
      cumulative_counts: years.map((y) => {
        cumulative += yearCounts[y];
        return cumulative;
      }),
    };

    // Top makers
    const makerCounts: Record<string, { name: string; apps: number; flows: number; agents: number }> = {};
    apps.forEach((a) => {
      const id = a.properties.owner?.id;
      const name = a.properties.owner?.displayName || 'Unknown';
      if (id) {
        if (!makerCounts[id]) makerCounts[id] = { name, apps: 0, flows: 0, agents: 0 };
        makerCounts[id].apps++;
      }
    });
    flows.forEach((f) => {
      const id = f.properties.creator?.objectId;
      const name = f.properties.creator?.userName || 'Unknown';
      if (id) {
        if (!makerCounts[id]) makerCounts[id] = { name, apps: 0, flows: 0, agents: 0 };
        makerCounts[id].flows++;
      }
    });
    const topMakers = Object.values(makerCounts)
      .map((m) => ({
        name: m.name,
        resource_count: m.apps + m.flows + m.agents,
        subtitle: `${m.apps} apps, ${m.flows} flows, ${m.agents} agents`,
      }))
      .sort((a, b) => b.resource_count - a.resource_count)
      .slice(0, 5);

    // Flow status
    const statusCounts: Record<string, number> = {};
    flows.forEach((f) => {
      const state = f.properties.state || 'Unknown';
      const normalized =
        state === 'Started' ? 'Activated' :
        state === 'Stopped' ? 'Deactivated' :
        state === 'Suspended' ? 'Suspended' : state;
      statusCounts[normalized] = (statusCounts[normalized] || 0) + 1;
    });
    const flowStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: totalFlows > 0 ? Math.round((count / totalFlows) * 1000) / 10 : 0,
    }));

    // Top environments by resource count
    const envResourceCounts: Record<string, { name: string; count: number }> = {};
    environments.forEach((e) => {
      envResourceCounts[e.name] = { name: e.properties.displayName, count: 0 };
    });
    apps.forEach((a) => {
      const envName = a.properties.environment?.name;
      if (envName && envResourceCounts[envName]) envResourceCounts[envName].count++;
    });
    flows.forEach((f) => {
      const envName = f.properties.environment?.name;
      if (envName && envResourceCounts[envName]) envResourceCounts[envName].count++;
    });
    const topEnvironments = Object.values(envResourceCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((e) => ({ name: e.name, total_resources: e.count }));

    // Top connectors
    const connectorCounts: Record<string, number> = {};
    apps.forEach((a) => {
      const refs = a.properties.connectionReferences;
      if (refs) {
        Object.values(refs).forEach((ref) => {
          const id = ref.connectorId;
          if (id) {
            const name = id.split('/').pop() || id;
            connectorCounts[name] = (connectorCounts[name] || 0) + 1;
          }
        });
      }
    });
    const topConnectors = Object.entries(connectorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, usage_count]) => ({ name, usage_count }));

    // Environments by type
    const typeCounts: Record<string, number> = {};
    environments.forEach((e) => {
      const t = e.properties.environmentType || 'Unknown';
      typeCounts[t] = (typeCounts[t] || 0) + 1;
    });
    const totalEnvs = environments.length;
    const environmentsByType = Object.entries(typeCounts).map(([type, count]) => ({
      type,
      count,
      percentage: totalEnvs > 0 ? Math.round((count / totalEnvs) * 1000) / 10 : 0,
    }));

    // Premium vs Standard (based on connector usage)
    const premiumConnectors = new Set([
      'shared_commondataserviceforapps', 'shared_sql', 'shared_azureblob',
      'shared_keyvault', 'shared_http', 'shared_custom',
    ]);
    let premiumCount = 0;
    let standardCount = 0;
    apps.forEach((a) => {
      const refs = a.properties.connectionReferences;
      if (refs) {
        const hasPremium = Object.values(refs).some((ref) => {
          const name = ref.connectorId?.split('/').pop() || '';
          return premiumConnectors.has(name);
        });
        if (hasPremium) premiumCount++;
        else standardCount++;
      } else {
        standardCount++;
      }
    });
    const premTotal = premiumCount + standardCount;
    const premiumVsStandard = {
      premium_count: premiumCount,
      standard_count: standardCount,
      premium_percentage: premTotal > 0 ? Math.round((premiumCount / premTotal) * 1000) / 10 : 0,
      standard_percentage: premTotal > 0 ? Math.round((standardCount / premTotal) * 1000) / 10 : 0,
    };

    const report = {
      generatedAt: new Date().toISOString(),
      commandName: 'azure-function',
      summary: {
        tenant_name: 'Power Platform Tenant',
        total_resources: totalResources,
        apps: totalApps,
        flows: totalFlows,
        agents: totalAgents,
        environments: environments.length,
        environment_groups: envGroupSet.size,
        connectors: Object.keys(connectorCounts).length,
        makers: makerSet.size,
        orphaned: orphanedApps + orphanedFlows,
        quarantined: 0,
        all_resources: totalResources,
        all_info: totalResources + environments.length,
      },
      resourceComposition,
      adoptionOverTime,
      topMakers,
      flowStatus,
      topEnvironments,
      topConnectors,
      environmentsByType,
      premiumVsStandard,
      metadata: {
        fields_loaded: totalResources + environments.length,
      },
    };

    return {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      jsonBody: report,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      status: 500,
      jsonBody: { error: 'Failed to fetch Power Platform data', details: message },
    };
  }
}

app.http('refreshData', {
  methods: ['GET', 'POST', 'OPTIONS'],
  authLevel: 'anonymous',
  handler: refreshData,
});
