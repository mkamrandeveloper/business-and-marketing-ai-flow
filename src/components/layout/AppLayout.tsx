'use client';
// src/components/layout/AppLayout.tsx
import Sidebar from './Sidebar';
import Topbar from './Topbar';

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
  user?: { name: string; role: string };
}

export default function AppLayout({ children, title, user }: AppLayoutProps) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Topbar title={title} user={user} />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </main>
        <footer style={{ padding: '14px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-2)', flexShrink: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>© 2026 AIFlow Automations. All rights reserved.</span>
          <div style={{ display: 'flex', gap: 20 }}>
            {['Documentation', 'API Reference', 'Status', 'Support'].map(l => (
              <span key={l} style={{ fontSize: 12, color: 'var(--text-3)', cursor: 'pointer' }}>{l}</span>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
}
