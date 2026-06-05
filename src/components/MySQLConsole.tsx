import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Database, Terminal, Play, RotateCcw, ShieldAlert, Cpu, 
  HelpCircle, AlertCircle, CheckCircle2, ChevronRight, HardDrive, Network, ListCollapse, RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
import { SQLQueryResult } from '../lib/mysql';

interface MySQLConsoleProps {
  mysqlLogs: Array<{
    id: string;
    timestamp: string;
    type: string;
    message: string;
  }>;
  onRefreshDB: () => void;
}

export const MySQLConsole: React.FC<MySQLConsoleProps> = ({ mysqlLogs, onRefreshDB }) => {
  const [query, setQuery] = useState('SELECT * FROM leads;');
  const [result, setResult] = useState<SQLQueryResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [serverMetrics, setServerMetrics] = useState({
    status: 'ONLINE',
    version: '8.0.35-community',
    port: 3306,
    queryCount: 0,
    connections: 1,
    engine: 'InnoDB',
    databaseName: 'roytech_sourcing'
  });

  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Suggested quick-query templates
  const queryTemplates = [
    { title: 'See All Leads', sql: 'SELECT * FROM leads ORDER BY amount DESC;' },
    { title: 'Count Status Groups', sql: "SELECT status, COUNT(*) FROM leads GROUP BY status;" },
    { title: 'Sourcing Volume by Agent', sql: "SELECT agentName, SUM(amount) FROM leads GROUP BY agentName;" },
    { title: 'Active CRM Users', sql: "SELECT name, role, email, active FROM users;" },
    { title: 'Recent Audits', sql: "SELECT action, userName, timestamp FROM audit_logs ORDER BY timestamp DESC LIMIT 5;" },
    { title: 'Get Large LAP Loans', sql: "SELECT applicantName, amount, status FROM leads WHERE loanType = 'Loan Against Property' AND amount >= 1500000;" }
  ];

  const executeSQL = useCallback(async (sqlString: string) => {
    setIsEvaluating(true);
    setResult(null);
    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sqlString })
      });
      const data = await res.json();
      setResult(data);
      onRefreshDB(); // Synchronize page tables state on updates
    } catch (error: any) {
      setResult({
        columns: ['Error'],
        rows: [{ Error: error.message || 'Compiler failed connection.' }],
        affectedRows: 0,
        executionTimeMs: 0,
        error: error.message || 'Execution error.'
      });
    } finally {
      setIsEvaluating(false);
    }
  }, [onRefreshDB]);

  // Fetch initial schema / counts or execute default query
  useEffect(() => {
    executeSQL('SELECT * FROM leads;');
  }, [executeSQL]);

  // Update query counter whenever logs expand
  useEffect(() => {
    if (mysqlLogs.length > 0) {
      const qCount = mysqlLogs.filter(l => l.type === 'QUERY').length;
      setServerMetrics(prev => ({
        ...prev,
        queryCount: qCount || prev.queryCount
      }));
    }
  }, [mysqlLogs]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    executeSQL(query);
  };

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Top Banner Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-3xl shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500 rounded-2xl">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Server Status</span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-0.5">
              <span>{serverMetrics.status}</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-ping"></span>
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-3xl shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/30 text-blue-500 rounded-2xl">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Port & Engine</span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
              localhost:{serverMetrics.port} ({serverMetrics.engine})
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-3xl shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Database / Schema</span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
              {serverMetrics.databaseName}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-3xl shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 text-amber-500 rounded-2xl">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Queries Compiled</span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
              {serverMetrics.queryCount} SQL Executions
            </span>
          </div>
        </div>

      </div>

      {/* Main Terminal and Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left COLUMN: Relational Explorer & Quick Commands */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Tables Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b dark:border-slate-800 pb-2">
              <span className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-100 text-xs">
                <Database className="w-4 h-4 text-blue-500" /> Database Relational Schema
              </span>
              <span className="text-[9px] font-mono font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full">5 Tables</span>
            </div>

            <div className="space-y-2">
              {[
                { name: 'leads', rows: 'Customer Applications', keys: 'PRI_KEY: id, FOR_KEY: agentId' },
                { name: 'users', rows: 'Sourcing Partners', keys: 'PRI_KEY: id, UNIQUE: username' },
                { name: 'messages', rows: 'CRM Communications', keys: 'PRI_KEY: id, FOR_KEY: senderId' },
                { name: 'audit_logs', rows: 'Secure Activity Ledger', keys: 'PRI_KEY: id, INDEX: timestamp' },
                { name: 'notifications', rows: 'User Alert Inboxes', keys: 'PRI_KEY: id, INDEX: userId' }
              ].map(table => (
                <div 
                  key={table.name}
                  onClick={() => {
                    const presetSql = `SELECT * FROM ${table.name};`;
                    setQuery(presetSql);
                    executeSQL(presetSql);
                  }}
                  className="p-3 border border-slate-50 dark:border-slate-850 hover:border-blue-300 dark:hover:border-blue-900 rounded-2xl hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-500 flex items-center gap-1.5">
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" /> {table.name}
                    </span>
                    <span className="text-[9px] text-slate-400 italic">{table.rows}</span>
                  </div>
                  <div className="text-[9px] font-mono text-slate-400 pl-5 mt-1">
                    {table.keys}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Preset templates */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 pb-2 border-b dark:border-slate-800">
              <Play className="w-3.5 h-3.5 text-blue-500" /> Relational Query Templates
            </h4>

            <div className="space-y-2">
              {queryTemplates.map((tmpl, idx) => (
                <button 
                  key={idx}
                  onClick={() => {
                    setQuery(tmpl.sql);
                    executeSQL(tmpl.sql);
                  }}
                  className="w-full text-left p-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500 dark:hover:border-blue-900 text-[10px] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/20 dark:hover:bg-blue-950/10 font-mono transition-all text-slate-500 dark:text-slate-400"
                >
                  <span className="font-bold font-sans text-slate-800 dark:text-slate-350 block mb-0.5">{tmpl.title}</span>
                  {tmpl.sql}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Center/Right COLUMN: Interactive SQL Terminal & Console Outputs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* SQL Input terminal panel */}
          <div className="bg-slate-950 border border-slate-900 rounded-3xl p-5 shadow-2xl flex flex-col min-h-[180px]">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
              <span className="text-emerald-400 font-bold font-mono tracking-wide flex items-center gap-1.5">
                <Terminal className="w-4 h-4" /> mysql&gt;_ query compiler terminal console
              </span>
              <span className="text-[9px] font-mono text-slate-500">ENGINE: MYSQL-v8.0.35</span>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-grow flex flex-col space-y-3">
              <div className="relative flex-grow">
                <textarea 
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter standard relational SQL query syntax..."
                  className="w-full h-24 p-3 bg-slate-900/60 text-slate-100 border border-slate-900 rounded-2xl font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-550 outline-none resize-none placeholder:text-slate-600"
                />
              </div>

              <div className="flex justify-between items-center">
                <div className="text-[10px] text-slate-500 font-mono">
                  Press Run or Click preset template to compile.
                </div>
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setQuery('')}
                    className="px-3.5 py-2 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-900 rounded-xl transition-all font-bold text-[10px] uppercase font-mono"
                  >
                    Clear
                  </button>
                  <button 
                    type="submit" 
                    disabled={isEvaluating}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all text-[10px] uppercase font-mono"
                  >
                    {isEvaluating ? (
                      <span className="h-3 w-3 border-2 border-white border-t-transparent animate-spin rounded-full"></span>
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    Run SQL Query
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* SQL Tabular Output Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b dark:border-slate-800 pb-2">
              <span className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-100 text-xs">
                <Play className="w-4 h-4 text-emerald-500" /> Query ResultSet Grid Output
              </span>
              {result && (
                <span className="text-[10px] font-mono text-slate-400">
                  {result.error ? 'Compile Error' : `Rows: ${result.rows.length} rows (${result.executionTimeMs}ms)`}
                </span>
              )}
            </div>

            {isEvaluating && (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <span className="h-5 w-5 border-2 border-blue-500 border-t-transparent animate-spin rounded-full inline-block"></span>
                <p className="text-[10px] font-mono">Executing query plan analyzer...</p>
              </div>
            )}

            {!isEvaluating && !result && (
              <div className="py-12 text-center text-slate-400 font-mono italic">
                Terminal idle. Execute an SQL query above to pull output matrices.
              </div>
            )}

            {!isEvaluating && result && (
              <div className="space-y-3">
                {result.error ? (
                  <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 text-rose-700 dark:text-rose-400 rounded-2xl flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-rose-500 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-bold font-mono text-[10px]">MySQL Compilation Diagnostics Error (1064):</span>
                      <p className="font-mono text-[11px] leading-tight text-slate-800 dark:text-slate-300">
                        {result.error}
                      </p>
                    </div>
                  </div>
                ) : result.rows.length === 0 ? (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 text-slate-400 font-mono italic text-center rounded-2xl">
                    Query completed. Empty resultset (0 rows returned).
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl">
                    <table className="w-full text-left border-collapse font-mono text-[10px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 text-slate-500">
                          {result.columns.map(col => (
                            <th key={col} className="p-2.5 font-extrabold tracking-tight uppercase">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                        {result.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/40">
                            {result.columns.map(col => {
                              const val = row[col];
                              return (
                                <td key={col} className="p-2.5 text-slate-700 dark:text-slate-300 max-w-[200px] truncate">
                                  {val === null || val === undefined ? 'NULL' : typeof val === 'object' ? JSON.stringify(val) : String(val)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {result.message && !result.error && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 text-emerald-800 dark:text-emerald-400 rounded-2xl text-[10px] font-mono flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>{result.message} (0.0{result.executionTimeMs} sec)</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* MySQL Daemon Log Console Streams */}
          <div className="bg-slate-950 border border-slate-900 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <span className="text-blue-400 font-bold font-mono tracking-wide flex items-center gap-1.5">
                <HardDrive className="w-4 h-4" /> Integrated mysql_daemon engine logs
              </span>
              <span className="text-[9px] font-mono text-slate-500 animate-pulse">● LIVE CONNECTED</span>
            </div>

            <div className="space-y-2 bg-black/40 p-4 rounded-2xl max-h-[220px] overflow-y-auto font-mono text-[9px] leading-relaxed text-slate-400">
              {mysqlLogs.slice().reverse().map((log) => {
                let badgeColor = 'text-blue-400 bg-blue-950/40';
                if (log.type === 'QUERY') badgeColor = 'text-purple-400 bg-purple-950/40 border-purple-900/30';
                if (log.type === 'ERROR') badgeColor = 'text-rose-450 bg-rose-950/40 border-rose-900/30';
                if (log.type === 'TX') badgeColor = 'text-emerald-450 bg-emerald-950/40 border-emerald-900/30';

                return (
                  <div key={log.id} className="flex gap-2 items-start py-0.5 hover:bg-slate-900/40 hover:text-slate-200 transition-colors">
                    <span className="text-slate-650 shrink-0 select-none">[{log.timestamp.substring(11, 19)}]</span>
                    <span className={`px-1 rounded text-[8px] font-bold shrink-0 ${badgeColor}`}>{log.type}</span>
                    <span className="text-slate-300 break-all">{log.message}</span>
                  </div>
                );
              })}
              {mysqlLogs.length === 0 && (
                <div className="text-center text-slate-600 italic py-4">
                  No daemon events logged.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
