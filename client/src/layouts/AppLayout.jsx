import { useState } from 'react';
import { BriefcaseBusiness, LayoutDashboard, Menu, Settings, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export default function AppLayout({ children }) {
  const [open, setOpen] = useState(false);

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/applications', label: 'Applications', icon: Users },
    { to: '/jobs', label: 'Jobs', icon: BriefcaseBusiness },
  ];

  return (
    <div className="min-h-screen bg-[#f6f7f5]">
      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 w-64 border-r border-gray-200',
          'bg-white transition-transform md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-20 items-center border-b border-gray-100 px-6">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#174b34] text-sm font-bold text-white"
          >
            L
          </div>
          <div className="ml-3">
            <p className="font-bold text-gray-900">Loagma</p>
            <p className="text-xs text-gray-500">Hiring workspace</p>
          </div>
        </div>

        <nav className="space-y-1 p-4">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => [
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                isActive
                  ? 'bg-emerald-50 text-[#174b34]'
                  : 'text-gray-600 hover:bg-gray-50',
              ].join(' ')}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-5 left-4 right-4">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-500">
            <Settings size={17} />
            Settings
          </div>
        </div>
      </aside>

      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-20 bg-black/20 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <main className="md:pl-64">
        <header className="flex h-16 items-center border-b border-gray-200 bg-white px-4 md:px-8">
          <button
            aria-label="Open menu"
            className="mr-3 rounded-md p-2 md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu size={20} />
          </button>
          <p className="text-sm font-semibold text-gray-700">Loagma Hiring Team</p>
        </header>
        <div className="mx-auto max-w-[1440px] p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
