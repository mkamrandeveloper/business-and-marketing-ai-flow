'use client';
// src/app/settings/page.tsx
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';

interface Integration { id: string; serviceName: string; displayName: string; isActive: boolean; lastSyncedAt?: string }

const MOCK_INTEGRATIONS: Integration[] = [
  { id: '1', serviceName: 'openai', displayName: 'OpenAI', isActive: true, lastSyncedAt: new Date(Date.now()-120000).toISOString() },
  { id: '2', serviceName: 'slack', displayName: 'Slack', isActive: true, lastSyncedAt: new Date(Date.now()-3600000).toISOString() },
  { id: '3', serviceName: 'stripe', displayName: 'Stripe', isActive: false, lastSyncedAt: new Date(Date.now()-259200000).toISOString() },
  { id: '4', serviceName: 's3', displayName: 'AWS S3', isActive: true, lastSyncedAt: new Date().toISOString() },
  { id: '5', serviceName: 'anthropic', displayName: 'Anthropic', isActive: true, lastSyncedAt: new Date(Date.now()-86400000).toISOString() },
];

const INT_META: Record<string, { icon: string; bg: string; desc: string }> = {
  openai:    { icon: '⚡', bg: 'rgba(0,212,200,0.08)', desc: 'AI text & image generation' },
  slack:     { icon: '#',  bg: 'rgba(79,142,247,0.08)', desc: 'Team notifications & alerts' },
  stripe:    { icon: '💳', bg: 'rgba(34,197,94,0.08)', desc: 'Payment processing sync' },
  s3:        { icon: '☁', bg: 'rgba(79,142,247,0.08)', desc: 'Cloud storage & assets' },
  anthropic: { icon: '○',  bg: 'rgba(167,139,250,0.08)', desc: 'Claude model API access' },
};

const NAV_ITEMS = ['Integrations', 'API Keys', 'SMTP Settings', 'Operator Profile'];
const NAV_ICONS = ['🔗', '🔑', '✉', '👤'];

function timeAgo(iso?: string) {
  if (!iso) return 'Never';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff/60000)} mins ago`;
  if (diff < 86400000) return `${Math.floor(diff/3600000)} hours ago`;
  return `${Math.floor(diff/86400000)} days ago`;
}

export default function SettingsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [activeNav, setActiveNav] = useState('Integrations');
  const [intSearch, setIntSearch] = useState('');

  useEffect(() => {
    fetch('/api/integrations')
      .then(r => r.json())
      .then(r => { if (r.success) setIntegrations(r.data); })
      .catch(() => setIntegrations(MOCK_INTEGRATIONS));
  }, []);

  const filtered = integrations.filter(i =>
    !intSearch || i.displayName.toLowerCase().includes(intSearch.toLowerCase()) || i.serviceName.toLowerCase().includes(intSearch.toLowerCase())
  );

  return (
    <AppLayout title="Settings" user={{ name: 'Alex Rivera', role: 'Admin' }}>
      <div style={{ padding: 24 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text)' }}>System Configuration</h1>
          <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4, maxWidth: 560 }}>Manage your enterprise integrations, security credentials, and communication protocols. Changes are applied in real-time across your active workflows.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>
          {/* Settings nav */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, height: 'fit-content' }}>
            {NAV_ITEMS.map((item, i) => (
              <div key={item} onClick={() => setActiveNav(item)} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: activeNav === item ? 'var(--text)' : 'var(--text-2)', background: activeNav === item ? 'var(--bg-3)' : 'transparent', transition: 'all 0.15s', marginBottom: 2 }}>
                <span style={{ fontSize: 14 }}>{NAV_ICONS[i]}</span>
                {item}
              </div>
            ))}
          </div>

          {/* Settings content */}
          <div>
            {activeNav === 'Integrations' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <div style={{ flex: 1, height: 36, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px' }}>
                    <span style={{ color: 'var(--text-3)' }}>🔍</span>
                    <input value={intSearch} onChange={e => setIntSearch(e.target.value)} placeholder="Search connectors..." style={{ background: 'none', border: 'none', outline: 'none', color: 'var(--text-2)', fontSize: 13, flex: 1 }} />
                  </div>
                  <button style={{ height: 36, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--cyan)', color: '#000', border: 'none', cursor: 'pointer' }}>+ Add Integration</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 24 }}>
                  {filtered.map(int => {
                    const meta = INT_META[int.serviceName] ?? { icon: '⚙', bg: 'var(--bg-3)', desc: 'Integration' };
                    return (
                      <div key={int.id} style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 36, height: 36, background: meta.bg, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{meta.icon}</div>
                            <div>
                              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>{int.displayName}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{meta.desc}</div>
                            </div>
                          </div>
                          <span style={{ background: int.isActive ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.04)', color: int.isActive ? '#22c55e' : '#555a6a', border: `1px solid ${int.isActive ? '#22c55e30' : 'rgba(255,255,255,0.12)'}`, borderRadius: 20, padding: '3px 9px', fontSize: 11, fontWeight: 500 }}>
                            {int.isActive ? 'Active' : 'Offline'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 12 }}>Last synced: {timeAgo(int.lastSyncedAt)}</div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button style={{ height: 28, padding: '0 12px', fontSize: 12, borderRadius: 6, background: 'var(--bg-2)', border: '1px solid var(--border-2)', color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'var(--font-sans)', flex: 1 }}>Configure</button>
                          <button style={{ height: 28, padding: '0 12px', fontSize: 12, borderRadius: 6, background: 'var(--bg-2)', border: '1px solid var(--border-2)', color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 5, flex: 1, justifyContent: 'center' }}>↻ Test</button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Dev component library card */}
                <div style={{ background: 'rgba(0,212,200,0.04)', border: '1px solid var(--cyan)', borderRadius: 10, padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 22, color: 'var(--cyan)' }}>🛡</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cyan)' }}>Developer Component Library</div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-3)', marginTop: 2 }}>Access our system-wide shared components, icons, and typography guidelines to maintain visual consistency across your custom extensions.</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexShrink: 0, marginLeft: 20 }}>
                    <button style={{ height: 34, padding: '0 14px', background: 'var(--bg-2)', border: '1px solid var(--border-2)', borderRadius: 8, color: 'var(--text-2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 6 }}>↗ View Docs</button>
                    <button style={{ height: 34, padding: '0 14px', background: 'var(--cyan)', border: 'none', borderRadius: 8, color: '#000', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Open Library</button>
                  </div>
                </div>
              </>
            )}

            {activeNav === 'API Keys' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 16 }}>API Keys</h2>
                <div style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>Production Key</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>aif_prod_••••••••••••••••••••••••••••••••</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ height: 28, padding: '0 12px', background: 'var(--bg-2)', border: '1px solid var(--border-2)', borderRadius: 6, color: 'var(--text-2)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Copy</button>
                    <button style={{ height: 28, padding: '0 12px', background: 'var(--pink-bg)', border: '1px solid #ff3b6b30', borderRadius: 6, color: 'var(--pink)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Revoke</button>
                  </div>
                </div>
                <button style={{ height: 34, padding: '0 14px', background: 'var(--cyan)', border: 'none', borderRadius: 8, color: '#000', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>+ Generate New Key</button>
              </div>
            )}

            {activeNav === 'SMTP Settings' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 20 }}>SMTP Configuration</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {[
                    { label: 'SMTP Host', placeholder: 'smtp.mailgun.org' },
                    { label: 'SMTP Port', placeholder: '587' },
                    { label: 'SMTP User', placeholder: 'postmaster@yourdomain.com' },
                    { label: 'SMTP Password', placeholder: '••••••••••••' },
                    { label: 'From Email', placeholder: 'noreply@yourdomain.com' },
                    { label: 'From Name', placeholder: 'AIFlow Automations' },
                  ].map(({ label, placeholder }) => (
                    <div key={label}>
                      <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 6, fontWeight: 500 }}>{label}</div>
                      <input placeholder={placeholder} style={{ width: '100%', height: 36, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, padding: '0 12px', color: 'var(--text)', fontSize: 13, outline: 'none', fontFamily: 'var(--font-sans)' }} />
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
                  <button style={{ height: 34, padding: '0 14px', background: 'var(--bg-3)', border: '1px solid var(--border-2)', borderRadius: 8, color: 'var(--text-2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Send Test Email</button>
                  <button style={{ height: 34, padding: '0 14px', background: 'var(--cyan)', border: 'none', borderRadius: 8, color: '#000', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Save Settings</button>
                </div>
              </div>
            )}

            {activeNav === 'Operator Profile' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 20 }}>Operator Profile</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, padding: 20, background: 'var(--bg-3)', borderRadius: 10 }}>
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--cyan-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#000' }}>AR</div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)' }}>Alex Rivera</div>
                    <div style={{ fontSize: 13, color: 'var(--text-3)' }}>alex@aiflow.dev</div>
                    <div style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 4 }}>Admin • Pro Plan</div>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {[['Full Name', 'Alex Rivera'], ['Email', 'alex@aiflow.dev'], ['Company', 'AIFlow Automations'], ['Timezone', 'UTC-5 (Eastern)']].map(([label, val]) => (
                    <div key={label}>
                      <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 6, fontWeight: 500 }}>{label}</div>
                      <input defaultValue={val} style={{ width: '100%', height: 36, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, padding: '0 12px', color: 'var(--text)', fontSize: 13, outline: 'none', fontFamily: 'var(--font-sans)' }} />
                    </div>
                  ))}
                </div>
                <button style={{ height: 34, padding: '0 14px', background: 'var(--cyan)', border: 'none', borderRadius: 8, color: '#000', fontSize: 13, fontWeight: 600, cursor: 'pointer', marginTop: 20 }}>Save Profile</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
