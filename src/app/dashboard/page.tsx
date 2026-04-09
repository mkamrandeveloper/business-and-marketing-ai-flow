'use client';
// src/app/dashboard/page.tsx
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import AppLayout from '@/components/layout/AppLayout';

interface DashboardData {
  stats: { totalRuns: number; totalRunsDelta: number; successRate: number; successRateDelta: number; activeFlows: number; errors: number; errorsDelta: number };
  recentActivity: Array<{ id: string; status: string; workflowName: string; startedAt: string; durationMs: number }>;
  volumeByDay: Array<{ day: string; count: number }>;
  topFailures: Array<{ reason: string; count: number }>;
}

const MOCK_USER = { name: 'Alex Rivera', role: 'Admin' };

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(r => r.json())
      .then(r => { if (r.success) setData(r.data); })
      .catch(() => {
        // Use mock data for demo
        setData({
          stats: { totalRuns: 48294, totalRunsDelta: 12.5, successRate: 99.2, successRateDelta: 0.4, activeFlows: 124, errors: 82, errorsDelta: 4.3 },
          recentActivity: [
            { id: '1', status: 'SUCCESS', workflowName: 'Shopify Sync Pro', startedAt: new Date(Date.now() - 120000).toISOString(), durationMs: 1200 },
            { id: '2', status: 'FAILED', workflowName: 'Lead Enrichment AI', startedAt: new Date(Date.now() - 840000).toISOString(), durationMs: 800 },
            { id: '3', status: 'SUCCESS', workflowName: 'Zendesk Ticket Router', startedAt: new Date(Date.now() - 1680000).toISOString(), durationMs: 3400 },
            { id: '4', status: 'SUCCESS', workflowName: 'Invoice PDF Generator', startedAt: new Date(Date.now() - 3600000).toISOString(), durationMs: 2100 },
            { id: '5', status: 'SUCCESS', workflowName: 'Slack Notification Hub', startedAt: new Date(Date.now() - 7200000).toISOString(), durationMs: 400 },
          ],
          volumeByDay: [
            { day: 'Tue', count: 4000 }, { day: 'Wed', count: 5500 }, { day: 'Thu', count: 8000 },
            { day: 'Fri', count: 7000 }, { day: 'Sat', count: 3000 }, { day: 'Sun', count: 2200 },
          ],
          topFailures: [
            { reason: 'Timeout', count: 34 }, { reason: 'Auth', count: 25 },
            { reason: 'Rate Limit', count: 14 }, { reason: 'Schema', count: 9 },
          ],
        });
      });
  }, []);

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  }

  const maxFailures = Math.max(...(data?.topFailures.map(f => f.count) ?? [1]));

  return (
    <AppLayout title="Dashboard" user={MOCK_USER}>
      <div style={{ padding: 24 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text)' }}>Welcome back, Alex</h1>
            <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 3 }}>Your automation fleet is running smoothly with {data?.stats.successRate ?? '—'}% success rate.</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link href="/workflows" style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--bg-3)', color: 'var(--text)', border: '1px solid var(--border-2)', textDecoration: 'none' }}>
              ▶ Run test workflow
            </Link>
            <Link href="/workflows/new" style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--cyan)', color: '#000', textDecoration: 'none' }}>
              + Create workflow
            </Link>
          </div>
        </div>

        {/* Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: 'Total Runs', value: data?.stats.totalRuns?.toLocaleString() ?? '—', delta: data?.stats.totalRunsDelta, icon: '⚡', iconBg: '#00d4c815', iconColor: 'var(--cyan)' },
            { label: 'Success Rate', value: `${data?.stats.successRate ?? '—'}%`, delta: data?.stats.successRateDelta, icon: '✓', iconBg: '#22c55e15', iconColor: 'var(--green)' },
            { label: 'Active Flows', value: data?.stats.activeFlows ?? '—', delta: -2.1, icon: '◎', iconBg: '#a78bfa20', iconColor: '#a78bfa', deltaInverted: true },
            { label: 'Errors', value: data?.stats.errors ?? '—', delta: data?.stats.errorsDelta, icon: '!', iconBg: '#ff3b6b15', iconColor: 'var(--pink)', deltaInverted: true },
          ].map(({ label, value, delta, icon, iconBg, iconColor, deltaInverted }) => (
            <div key={label} style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px 20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6, fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--text)', lineHeight: 1.1 }}>{value}</div>
                <div style={{ fontSize: 11.5, marginTop: 6, display: 'flex', alignItems: 'center', gap: 3, color: delta !== undefined ? ((deltaInverted ? delta < 0 : delta > 0) ? 'var(--green)' : 'var(--pink)') : 'var(--text-3)' }}>
                  {delta !== undefined && (delta > 0 ? '↑' : '↓')}
                  {delta !== undefined && `${Math.abs(delta).toFixed(1)}% vs last 7d`}
                </div>
              </div>
              <div style={{ width: 36, height: 36, background: iconBg, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: iconColor, fontSize: 16, fontWeight: 700 }}>{icon}</div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
          {/* Health Donut */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 2 }}>Health Distribution</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16 }}>Outcome of last 10,000 runs</div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <svg width="140" height="140" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="54" fill="none" stroke="#1a1e28" strokeWidth="20"/>
                <circle cx="70" cy="70" r="54" fill="none" stroke="#22c55e" strokeWidth="20" strokeDasharray="305 339" transform="rotate(-90 70 70)" strokeLinecap="round"/>
                <circle cx="70" cy="70" r="54" fill="none" stroke="#f59e0b" strokeWidth="20" strokeDasharray="22 339" strokeDashoffset="-305" transform="rotate(-90 70 70)" strokeLinecap="round"/>
                <circle cx="70" cy="70" r="54" fill="none" stroke="#ff3b6b" strokeWidth="20" strokeDasharray="12 339" strokeDashoffset="-327" transform="rotate(-90 70 70)" strokeLinecap="round"/>
              </svg>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
              {[{ color: '#22c55e', label: 'Success 90%' }, { color: '#f59e0b', label: 'Warning 6.5%' }, { color: '#ff3b6b', label: 'Error 3.5%' }].map(({ color, label }) => (
                <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--text-3)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />{label}
                </span>
              ))}
            </div>
          </div>

          {/* Execution Volume */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 2 }}>Execution Volume</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8 }}>Run density across current week</div>
            <div style={{ height: 140 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.volumeByDay ?? []}>
                  <defs>
                    <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4c8" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00d4c8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="count" stroke="#00d4c8" fill="url(#cyanGrad)" strokeWidth={2} dot={false}/>
                  <Tooltip contentStyle={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 12 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              {data?.volumeByDay.map(d => <span key={d.day} style={{ fontSize: 11, color: 'var(--text-3)' }}>{d.day}</span>)}
            </div>
          </div>

          {/* Top Failures */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 2 }}>Top Failure Reasons</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16 }}>Most common blockers today</div>
            {data?.topFailures.map(f => (
              <div key={f.reason} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{f.reason}</span>
                  <span style={{ fontSize: 12, color: 'var(--pink)', fontWeight: 600 }}>{Math.round((f.count / maxFailures) * 42)}%</span>
                </div>
                <div style={{ height: 8, background: 'var(--bg-3)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(f.count / maxFailures) * 100}%`, background: 'var(--pink)', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity + Shortcuts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: 16 }}>
          {/* Recent Activity */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>Recent Activity</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Live stream of the latest executions</div>
              </div>
              <Link href="/logs" style={{ fontSize: 12.5, color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: 4 }}>View all logs ›</Link>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Status', 'Workflow', 'Time', 'Duration', 'Action'].map(h => <th key={h} style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.6px', padding: '10px 0', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {data?.recentActivity.map(a => (
                  <tr key={a.id}>
                    <td style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: a.status === 'SUCCESS' ? 'var(--green-bg)' : 'var(--pink-bg)', color: a.status === 'SUCCESS' ? 'var(--green)' : 'var(--pink)', border: `1px solid ${a.status === 'SUCCESS' ? '#22c55e30' : '#ff3b6b30'}` }}>
                        {a.status === 'FAILED' && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--pink)', display: 'inline-block' }} />}
                        {a.status === 'SUCCESS' ? 'Success' : 'Failed'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', fontWeight: 500, fontSize: 13, color: 'var(--text)' }}>{a.workflowName}</td>
                    <td style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', fontSize: 13, color: 'var(--text-3)' }}>{timeAgo(a.startedAt)}</td>
                    <td style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', fontSize: 13, color: 'var(--text)' }}>{a.durationMs ? `${(a.durationMs / 1000).toFixed(1)}s` : '—'}</td>
                    <td style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-3)', fontSize: 18 }}>↗</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* System Shortcuts */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>System Shortcuts</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14 }}>Rapid access to main modules</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { label: 'Create Flow', sub: 'New automation', icon: '+', iconBg: 'var(--bg-3)', iconColor: 'var(--cyan)', href: '/workflows/new' },
                { label: 'Import JSON', sub: 'From file/URL', icon: '↑', iconBg: 'var(--bg-3)', iconColor: '#a78bfa', href: '/workflows' },
                { label: 'API Docs', sub: 'Developer portal', icon: '📄', iconBg: 'var(--bg-3)', iconColor: 'var(--amber)', href: '#' },
                { label: 'Integrations', sub: '3rd party apps', icon: '🔗', iconBg: 'var(--bg-3)', iconColor: 'var(--blue)', href: '/settings' },
              ].map(({ label, sub, icon, iconBg, iconColor, href }) => (
                <Link key={label} href={href} style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, textDecoration: 'none' }}>
                  <div style={{ width: 32, height: 32, background: iconBg, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: iconColor, fontSize: 16 }}>{icon}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{label}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{sub}</div>
                </Link>
              ))}
              <Link href="/settings" style={{ background: 'var(--cyan)', borderRadius: 10, padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gridColumn: '1/-1', textDecoration: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18 }}>⚡</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#000', letterSpacing: '0.5px' }}>UPGRADE PLAN</div>
                    <div style={{ fontSize: 11.5, color: 'rgba(0,0,0,0.5)' }}>Unlock multi-step flows</div>
                  </div>
                </div>
                <button style={{ height: 28, padding: '0 14px', background: '#000', color: 'var(--cyan)', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Learn More</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
