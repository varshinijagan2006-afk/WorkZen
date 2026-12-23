import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const routeTitles = [
  { match: '/dashboard', title: 'Dashboard' },
  { match: '/my-tasks', title: 'My Tasks' },
  { match: '/tasks', title: 'Tasks' },
  { match: '/teams/', title: 'Team Details' },
  { match: '/teams', title: 'Teams' },
  { match: '/users', title: 'User Management' },
  { match: '/profile', title: 'Profile Settings' },
];

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const pageTitle =
    routeTitles.find((item) => location.pathname.startsWith(item.match))?.title ||
    'WorkZen';

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.info('Signed out of WorkZen.');
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur border-b border-[#E5E9E3] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-xl text-[#78827B] hover:text-[#17221D] hover:bg-[#F5F6F2] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-[#17221D] tracking-tight">
            {pageTitle}
          </h1>
          <span className="hidden md:inline-block text-xs font-medium text-[#78827B] border-l border-[#E5E9E3] pl-3">
            Plan better. Work smarter. Stay in sync.
          </span>
        </div>
      </div>

      {/* User dropdown menu */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex items-center gap-3 px-2.5 py-1.5 rounded-xl hover:bg-[#F5F6F2] transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-[#E7F0E9] border border-[#6D9B80]/30 text-[#17221D] flex items-center justify-center text-xs font-bold">
            {initials}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-semibold text-[#17221D] leading-tight">
              {user?.name}
            </p>
            <p className="text-[11px] font-medium text-[#78827B] capitalize leading-tight">
              {user?.role}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-[#78827B]" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E5E9E3] shadow-soft py-1.5 z-30">
            <div className="px-4 py-2.5 border-b border-[#E5E9E3]">
              <p className="text-sm font-semibold text-[#17221D] truncate">
                {user?.name}
              </p>
              <p className="text-xs text-[#78827B] truncate">{user?.email}</p>
            </div>

            <Link
              to="/profile"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#17221D] hover:bg-[#F5F6F2] transition-colors"
            >
              <UserIcon className="w-4 h-4 text-[#6D9B80]" />
              Profile Settings
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#B85D40] hover:bg-[#FDF1EC] transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#E99578]" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
