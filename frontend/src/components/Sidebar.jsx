import { NavLink, Link } from 'react-router-dom';
import {
  FaHome,
  FaSearch,
  FaHandHoldingHeart,
  FaFileInvoiceDollar,
  FaShieldAlt,
  FaSignInAlt,
  FaSignOutAlt,
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: FaHome, end: true },
  { to: '/explore', label: 'Explore Hospitals', icon: FaSearch },
  { to: '/impact', label: 'Impact Journey', icon: FaHandHoldingHeart },
  { to: '/transparency', label: 'Transparency Ledger', icon: FaFileInvoiceDollar },
];

const linkClass = ({ isActive }) =>
  [
    'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all duration-150',
    isActive
      ? 'bg-[#EBF5F1] text-[#145C47] font-semibold shadow-[inset_0_0_0_1px_rgba(27,122,94,0.14)]'
      : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900',
  ].join(' ');

function SidebarNavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink to={to} end={end} className={linkClass}>
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isActive
                ? 'bg-[#1B7A5E] text-white'
                : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
          </span>
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { user, logout } = useAuth();

  const canAccessGovernance =
    Boolean(user) &&
    (user.role === 'COUNTY_OFFICER' || user.role === 'FACILITY' || user.is_staff);

  return (
    <aside
      aria-label="Sidebar navigation"
      className="hidden lg:flex lg:flex-col lg:justify-between lg:w-64 lg:fixed lg:top-20 lg:h-[calc(100vh-6rem)] bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-y-auto z-20"
    >
      <div>
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
        </div>

        <nav aria-label="Primary" className="px-3 pb-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <SidebarNavItem key={item.to} {...item} />
          ))}

          {canAccessGovernance && (
            <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
              <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Administration
              </p>
              <SidebarNavItem
                to="/governance"
                label="Governance Portal"
                icon={FaShieldAlt}
              />
            </div>
          )}
        </nav>
      </div>

      <div className="p-3 bg-slate-50/70 border-t border-slate-100">
        {user ? (
          <button
            type="button"
            onClick={logout}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50/80 border border-slate-200/80 bg-white flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <FaSignOutAlt aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="w-full py-2.5 px-3 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <FaSignInAlt aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </aside>
  );
}