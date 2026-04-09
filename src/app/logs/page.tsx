'use client';
// src/app/logs/page.tsx
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';

interface LogEntry { id: string; status: string; startedAt: string; durationMs?: number; workflow?: { name: string }; triggeredBy: string; errorMessage?: string }

const MOCK_LOGS: LogEntry[] = [
  { id: 'run_a9f2c1', status: 'SUCCESS', startedAt: new Date(Date.now()-300000).toISOString(), durationMs: 1200, workflow: { name: 'Shopify Sync Pro' }, triggeredBy: 'webhook' },
  { id: 'run_b7e3d2', status: 'FAILED', startedAt: new Date(Date.now()-840000).toISOString(), durationMs: 800, workflow: { name: 'Lead Enrichment AI' }, triggeredBy: 'webhook', errorMessage: 'OpenAI rate limit exceeded' },
  { id: 'run_c5d4e3', status: 'SUCCESS', startedAt: new Date(Date.now()-1680000).toISOString(), durationMs: 3400, workflow: { name: 'Zendesk Ticket Router' }, triggeredBy: 'webhook' },
  { id: 'run_d3f5g4', status: 'SUCCESS', startedAt: new Date(Date.now()-3600000).toISOString(), durationMs: 2100, workflow: { name: 'Invoice PDF Generator' }, triggeredBy: 'cron' },
  { id: 'run_e1h6i5', status: 'RUNNING', startedAt: new Date(Date.now()-7200000).toISOString(), workflow: { name: 'Slack Notification Hub' }, triggeredBy: 'webhook' },
  { id: 'run_f8j7k6', status: 'WARNING', startedAt: new Date(Date.now()-14400000).toISOString(), durationMs: 4800, workflow: { name: 'Customer Support Triaging' }, triggeredBy: 'webhook' },
  { id: 'run_g6l8m7', status: 'SUCCESS', startedAt: new Date(Date.now()-28800000).toISOString(), durationMs: 11200, workflow: { name: 'Weekly Analytics Report' }, triggeredBy: 'cron' },
  { id: 'run_h4n9o8', status: 'SUCCESS', startedAt: new Date(Date.now()-57600000).toISOString(), durationMs: 900, workflow: { name: 'Shopify Sync Pro' }, triggeredBy: 'webhook' },
];

const STATUS_STYLES: Record<string, {bg:string;color:string;border:string;label:string}> = {
  SUCCESS: { bg:'rgba(34,197,94,0.1)', color:'#22c55e', border:'#22c55e30', label:'Success' },
  FAILED:  { bg:'rgba(255,59,107,0.1)', color:'#ff3b6b', border:'#ff3b6b30', label:'Failed' },
  RUNNING: { bg:'rgba(79,142,247,0.1)', color:'#4f8ef7', border:'#4f8ef730', label:'Running' },
  WARNING: { bg:'rgba(245,158,11,0.1)', color:'#f59e0b', border:'#f59e0b30', label:'Warning' },
  PENDING: { bg:'rgba(255,255,255,0.05)', color:'#8b90a0', border:'rgba(255,255,255,0.12)', label:'Pending' },
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState({ SUCCESS: 842, FAILED: 12, RUNNING: 4 });
  const [range, setRange] = useState('24H');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`/api/executions?range=${range.toLowerCase()}`)
      .then(r => r.json())
      .then(r => { if (r.success) { setLogs(r.data.logs); setStats(r.data.stats); } })
      .catch(() => setLogs(MOCK_LOGS));
  }, [range]);

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12: false });
  }

  const filtered = logs.filter(l =>
    !search ||
    l.id.toLowerCase().includes(search.toLowerCase()) ||
    l.workflow?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout title="Execution Logs" user={{ name: 'Alex Rivera', role: 'Admin' }}>
      <div style={{ padding: 24 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text)' }}>Execution Logs</h1>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16, flexWrap:'wrap' }}>
          <div style={{ display:'flex', background:'var(--bg-2)', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
            {['24H','7D','30D'].map(t => (
              <button key={t} onClick={() => setRange(t)} style={{ height:32, padding:'0 14px', background:range===t?'var(--bg-3)':'none', border:'none', color:range===t?'var(--text)':'var(--text-2)', fontFamily:'var(--font-sans)', fontSize:12.5, cursor:'pointer', fontWeight:500 }}>{t}</button>
            ))}
            <div style={{ width:1, background:'var(--border)' }} />
            <button style={{ height:32, padding:'0 12px', background:'none', border:'none', color:'var(--text-2)', fontFamily:'var(--font-sans)', fontSize:12.5, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>📅 Custom Range</button>
          </div>
          <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
            {[
              { label:`${stats.SUCCESS ?? 0} Success`, bg:'rgba(34,197,94,0.1)', color:'#22c55e', border:'#22c55e30' },
              { label:`${stats.FAILED ?? 0} Failed`, bg:'rgba(255,59,107,0.1)', color:'#ff3b6b', border:'#ff3b6b30' },
              { label:`${stats.RUNNING ?? 0} Running`, bg:'rgba(79,142,247,0.1)', color:'#4f8ef7', border:'#4f8ef730' },
            ].map(({ label, bg, color, border }) => (
              <div key={label} style={{ height:32, padding:'0 14px', borderRadius:8, fontSize:12.5, fontWeight:500, display:'flex', alignItems:'center', gap:6, background:bg, color, border:`1px solid ${border}` }}>{label}</div>
            ))}
          </div>
        </div>

        <div style={{ display:'flex', gap:10, marginBottom:16 }}>
          <div style={{ flex:1, height:36, background:'var(--bg-2)', border:'1px solid var(--border)', borderRadius:8, display:'flex', alignItems:'center', gap:8, padding:'0 12px' }}>
            <span style={{ color:'var(--text-3)', fontSize:13 }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by Run ID, Workflow Name, or Input Payload..." style={{ background:'none', border:'none', outline:'none', color:'var(--text-2)', fontSize:13, flex:1 }} />
          </div>
          <select style={{ height:36, background:'var(--bg-2)', border:'1px solid var(--border)', borderRadius:8, padding:'0 12px', color:'var(--text-2)', fontFamily:'var(--font-sans)', fontSize:13, outline:'none', cursor:'pointer' }}>
            <option>Workflow: All Workflows</option>
          </select>
          <button style={{ width:36, height:36, background:'var(--bg-2)', border:'1px solid var(--border)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'var(--text-3)', fontSize:14 }}>≡</button>
        </div>

        <div style={{ background:'var(--bg-2)', border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
          <div style={{ display:'grid', gridTemplateColumns:'100px 160px 1fr 140px 100px 80px', padding:'12px 16px', borderBottom:'1px solid var(--border)' }}>
            {['STATUS','TIMESTAMP','WORKFLOW','RUN ID','DURATION','ACTIONS'].map(h => (
              <span key={h} style={{ fontSize:11, fontWeight:600, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'0.5px' }}>{h}</span>
            ))}
          </div>
          {filtered.length === 0 ? (
            <div style={{ padding:'60px 0', textAlign:'center', color:'var(--text-3)', fontSize:13 }}>No execution logs found for this period</div>
          ) : filtered.map((log, i) => {
            const s = STATUS_STYLES[log.status] ?? STATUS_STYLES.PENDING;
            return (
              <div key={log.id} style={{ display:'grid', gridTemplateColumns:'100px 160px 1fr 140px 100px 80px', padding:'12px 16px', borderBottom:i<filtered.length-1?'1px solid var(--border)':'none', alignItems:'center' }}>
                <div>
                  <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 9px', borderRadius:20, fontSize:11, fontWeight:500, background:s.bg, color:s.color, border:`1px solid ${s.border}` }}>
                    {log.status==='RUNNING' && <span style={{ width:6, height:6, borderRadius:'50%', background:'#4f8ef7', display:'inline-block' }} />}
                    {s.label}
                  </span>
                </div>
                <div style={{ fontSize:12.5, color:'var(--text-2)', fontFamily:'var(--font-mono)' }}>{formatTime(log.startedAt)}</div>
                <div style={{ fontSize:13, fontWeight:500, color:'var(--text)' }}>{log.workflow?.name ?? '—'}</div>
                <div style={{ fontSize:11.5, color:'var(--text-3)', fontFamily:'var(--font-mono)' }}>{log.id}</div>
                <div style={{ fontSize:13, color:'var(--text-2)' }}>{log.durationMs ? `${(log.durationMs/1000).toFixed(1)}s` : '—'}</div>
                <div><span style={{ color:'var(--cyan)', fontSize:13, cursor:'pointer' }}>↗</span></div>
              </div>
            );
          })}
        </div>

        <div style={{ display:'flex', gap:20, marginTop:14, flexWrap:'wrap', alignItems:'center' }}>
          {[
            { color:'#22c55e', label:'Success (Nominal)' },
            { color:'#ff3b6b', label:'Failure (Manual Intervention)' },
            { color:'#4f8ef7', label:'Active Runner' },
            { color:'#f59e0b', label:'Warning (AI Low Conf)' },
          ].map(({ color, label }) => (
            <div key={label} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11.5, color:'var(--text-3)' }}>
              <span style={{ width:8, height:8, borderRadius:'50%', background:color, display:'inline-block' }} />{label}
            </div>
          ))}
          <div style={{ marginLeft:'auto', fontSize:12, color:'var(--text-3)' }}>
            Logs are retained for 30 days. <span style={{ color:'var(--cyan)', cursor:'pointer' }}>Upgrade for 1-year history.</span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
