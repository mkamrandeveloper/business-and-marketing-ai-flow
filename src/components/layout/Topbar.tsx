'use client';
// src/components/layout/Topbar.tsx

interface TopbarProps {
  title: string;
  user?: { name: string; role: string };
}

export default function Topbar({ title, user }: TopbarProps) {
  const initials = user?.name?.split(' ').map(n => n[0]).join('') ?? 'U';

  return (
    <header style={{ height: 52, background: 'var(--bg-2)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', flexShrink: 0 }}>
      <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap' }}>{title}</span>

      <div style={{ flex: 1, maxWidth: 340, height: 32, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px' }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input placeholder="Search workflows, logs, or keys..." style={{ background: 'none', border: 'none', outline: 'none', color: 'var(--text-2)', fontSize: 12.5, width: '100%' }} />
      </div>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Health badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-3)', border: '1px solid var(--green)', borderRadius: 20, padding: '5px 12px', fontSize: 12, color: 'var(--green)', fontWeight: 500 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)' }} className="online-pulse" />
          System Health: Optimal
        </div>

        {/* Notifications */}
        <div style={{ width: 32, height: 32, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <div style={{ position: 'absolute', top: 6, right: 6, width: 6, height: 6, borderRadius: '50%', background: 'var(--pink)' }} />
        </div>

        {/* User chip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text)' }}>{user?.name ?? 'User'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'capitalize' }}>{user?.role?.toLowerCase() ?? 'member'}</div>
          </div>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--cyan-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#000', position: 'relative' }}>
            {initials}
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', border: '2px solid var(--bg-2)' }} />
          </div>
        </div>
      </div>
    </header>
  );
}
