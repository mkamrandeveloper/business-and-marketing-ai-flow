'use client';
// src/components/layout/Sidebar.tsx
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function IconDashboard() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>;
}
function IconWorkflows() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M5 17l5-4M19 17l-5-4"/></svg>;
}
function IconLogs() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6"/></svg>;
}
function IconSettings() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>;
}
function IconUser() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
}
function IconLogout() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>;
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard', Icon: IconDashboard },
  { href: '/workflows', label: 'Workflows', Icon: IconWorkflows },
  { href: '/logs', label: 'Execution Logs', Icon: IconLogs },
  { href: '/settings', label: 'Settings', Icon: IconSettings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col h-full" style={{ width: 208, minWidth: 208, background: 'var(--bg-2)', borderRight: '1px solid var(--border)' }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 20px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ width: 34, height: 34, background: 'var(--cyan)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#000"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
        </div>
        <span style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.3px' }}>AIFlow</span>
      </div>

      {/* Main nav */}
      <nav style={{ flex: 1, padding: '12px 0' }}>
        {navItems.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 16px', margin: '1px 8px', borderRadius: 8,
              fontSize: 13.5, fontWeight: 500,
              color: active ? 'var(--cyan)' : 'var(--text-2)',
              background: active ? 'rgba(0,212,200,0.08)' : 'transparent',
              transition: 'all 0.15s',
            }}>
              <Icon width={16} height={16} style={{ flexShrink: 0 }} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom nav */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
        <Link href="/settings/profile" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px', margin: '1px 0', borderRadius: 8, fontSize: 13.5, fontWeight: 500, color: 'var(--text-2)', transition: 'all 0.15s' }}>
          <IconUser />
          Profile
        </Link>
        <button
          onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px', margin: '1px 0', borderRadius: 8, fontSize: 13.5, fontWeight: 500, color: 'rgba(255,59,107,0.5)', background: 'none', border: 'none', cursor: 'pointer', width: '100%', transition: 'all 0.15s' }}>
          <IconLogout />
          Logout
        </button>
      </div>
    </aside>
  );
}
