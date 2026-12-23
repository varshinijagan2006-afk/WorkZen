import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  ListTodo,
  Users,
  ShieldCheck,
  X,
  Leaf,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const primaryNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/tasks', label: 'All Tasks', icon: ListTodo },
  { to: '/teams', label: 'Teams', icon: Users },
];

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
      isActive
        ? 'bg-[#E7F0E9] text-[#17221D] font-semibold border border-[#6D9B80]/25'
        : 'text-[#78827B] font-medium hover:text-[#17221D] hover:bg-[#F5F6F2] border border-transparent'
    }`;

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#17221D]/25 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E5E9E3] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E9E3]">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E7F0E9] border border-[#6D9B80]/30 flex items-center justify-center">
              <Leaf className="w-4 h-4 text-[#6D9B80]" strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#17221D]">
                WorkZen
              </span>
              <span className="block text-[11px] font-medium text-[#78827B] leading-tight">
                Team Workspace
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#F5F6F2] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <p className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#78827B]">
            Workspace
          </p>
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={linkClass}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#6D9B80]' : 'text-[#78827B]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          {isAdmin && (
            <div className="pt-6">
              <p className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#78827B]">
                Administration
              </p>
              <NavLink to="/users" onClick={onClose} className={linkClass}>
                {({ isActive }) => (
                  <>
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#6D9B80]' : 'text-[#78827B]'
                      }`}
                    />
                    <span>Manage Users</span>
                  </>
                )}
              </NavLink>
            </div>
          )}
        </nav>

        {/* Tagline card */}
        <div className="p-4 border-t border-[#E5E9E3]">
          <div className="rounded-xl bg-[#F5F6F2] border border-[#E5E9E3] p-3.5">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#6D9B80]" />
              <p className="text-xs font-bold text-[#17221D]">WorkZen</p>
            </div>
            <p className="text-[11px] font-medium text-[#78827B] leading-relaxed">
              Plan better. Work smarter. Stay in sync.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
