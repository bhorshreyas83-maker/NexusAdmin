import { CheckCircle2, Database, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { systemAPI } from '../../services/api';

export function DatabaseStatusPill() {
  const [status, setStatus] = useState({ loading: true, connected: false, latencyMs: null, error: '' });

  const checkConnection = useCallback(async () => {
    setStatus((prev) => ({ ...prev, loading: true }));
    try {
      const res = await systemAPI.testDatabase();
      const info = res.data.data;
      setStatus({
        loading: false,
        connected: Boolean(info?.connected),
        latencyMs: info?.latencyMs ?? null,
        error: '',
      });
    } catch (err) {
      const apiData = err?.response?.data?.data;
      setStatus({
        loading: false,
        connected: false,
        latencyMs: null,
        error: apiData?.error || err?.message || 'Backend unreachable',
      });
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      checkConnection();
    }, 0);
    return () => clearTimeout(id);
  }, [checkConnection]);

  return (
    <button
      type="button"
      onClick={checkConnection}
      title={
        status.connected
          ? `AWS RDS MySQL Connected (${status.latencyMs}ms). Click to re-test.`
          : `Database Disconnected: ${status.error}. Click to retry.`
      }
      className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
        status.loading
          ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          : status.connected
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15'
          : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          status.loading
            ? 'bg-slate-400 animate-pulse'
            : status.connected
            ? 'bg-emerald-500'
            : 'bg-rose-500'
        }`}
      />
      <span>
        {status.loading
          ? 'Checking DB...'
          : status.connected
          ? `RDS Connected${status.latencyMs !== null ? ` (${status.latencyMs}ms)` : ''}`
          : 'DB Disconnected'}
      </span>
    </button>
  );
}

export function DatabaseStatusCard({ showTables = false }) {
  const [state, setState] = useState({
    loading: true,
    connected: false,
    info: null,
    tables: [],
    error: '',
  });

  const runTest = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const testRes = await systemAPI.testDatabase();
      const info = testRes.data.data;
      let tables = [];

      if (showTables && info?.connected) {
        try {
          const tablesRes = await systemAPI.getDatabaseTables();
          tables = tablesRes.data.data.tables || [];
        } catch {
          tables = [];
        }
      }

      setState({
        loading: false,
        connected: Boolean(info?.connected),
        info,
        tables,
        error: '',
      });
    } catch (err) {
      const apiData = err?.response?.data?.data;
      setState({
        loading: false,
        connected: false,
        info: apiData || null,
        tables: [],
        error: apiData?.error || err?.response?.data?.message || err?.message || 'Connection failed',
      });
    }
  }, [showTables]);

  useEffect(() => {
    const id = setTimeout(() => {
      runTest();
    }, 0);
    return () => clearTimeout(id);
  }, [runTest]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              state.connected
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AWS RDS MySQL Status
              </h3>
              {!state.loading && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    state.connected
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {state.connected ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Connected
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3" /> Disconnected
                    </>
                  )}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live SSL connection test via <code className="font-mono">SELECT NOW()</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runTest}
          disabled={state.loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${state.loading ? 'animate-spin' : ''}`} />
          Test Connection
        </button>
      </div>

      {state.info && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <span className="block text-slate-400">Database &amp; Host</span>
            <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100 truncate">
              {state.info.database || 'shreyasadmin'}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {state.info.host || 'N/A'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <span className="block text-slate-400">SSL &amp; CA Certificate</span>
            <span className="mt-1 inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {state.info.sslMode || 'require'} (
              {state.info.sslVerifiedWithCA ? 'AWS CA Verified' : 'TLS'})
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <span className="block text-slate-400">MySQL Server Time</span>
            <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">
              {state.info.serverTime ? new Date(state.info.serverTime).toLocaleString() : 'Unavailable'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <span className="block text-slate-400">Query Latency</span>
            <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">
              {state.info.latencyMs !== undefined && state.info.latencyMs !== null
                ? `${state.info.latencyMs} ms`
                : 'N/A'}
            </span>
          </div>
        </div>
      )}

      {!state.connected && state.error && (
        <div className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
          <strong>Connection Error:</strong> {state.error}
        </div>
      )}

      {showTables && state.tables.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Tables:</span>
          {state.tables.map((t) => (
            <span
              key={t.name}
              className="rounded-lg bg-indigo-500/10 px-2.5 py-1 font-medium text-indigo-700 dark:text-indigo-300"
            >
              {t.name} ({t.rowCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
