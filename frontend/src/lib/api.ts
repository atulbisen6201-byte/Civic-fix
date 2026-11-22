/**
 * CivicFix Diagnostic & Read-Only API Client
 * 
 * PHASE 1 SCOPE:
 * - Diagnostic and read-only operations only (health check and category telemetry).
 * - Core complaint CRUD operations remain strictly on the existing IssueService data flow.
 * - Guarded by the opt-in feature flag: VITE_API_GATEWAY_ENABLED
 */

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

export const isApiGatewayEnabled = import.meta.env.VITE_API_GATEWAY_ENABLED === 'true';

export interface HealthCheckResult {
  isHealthy: boolean;
  status?: string;
  uptimeSeconds?: number;
  error?: string;
}

/**
 * Perform a fast, non-blocking diagnostic health check against the Express backend
 */
export async function checkApiHealth(timeoutMs = 3000): Promise<HealthCheckResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        isHealthy: false,
        error: `HTTP ${res.status}: ${res.statusText}`,
      };
    }

    const data = await res.json();
    return {
      isHealthy: data.status === 'healthy',
      status: data.status,
      uptimeSeconds: data.uptimeSeconds,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    return {
      isHealthy: false,
      error: err.name === 'AbortError' ? 'Diagnostic health check timed out' : err.message,
    };
  }
}

/**
 * Diagnostic read-only category statistics (non-state-mutating)
 */
export async function fetchDiagnosticCategories(): Promise<any[] | null> {
  if (!isApiGatewayEnabled) {
    return null;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/stats/categories`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (err) {
    console.warn('[ApiClient] Diagnostic category fetch failed:', err);
    return null;
  }
}

