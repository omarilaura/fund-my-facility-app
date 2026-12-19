
import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  HeartHandshake,
  ChevronDown,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ArrowUpRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();

  const isGovernanceUser =
    user && ['COUNTY_OFFICER', 'FACILITY'].includes(user.role);

  const navItems = [
    { label: 'Home', path: '/', end: true },
    { label: 'Explore Hospitals', path: '/explore' },
    { label: 'Impact', path: '/impact' },
    { label: 'Transparency', path: '/transparency' },
    ...(isGovernanceUser
      ? [{ label: 'Governance Portal', path: '/governance' }]
      : [])
  ];

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navClass = ({ isActive }) =>
    `relative h-full flex items-center text-[13px] font-semibold tracking-[-0.1px] transition-colors duration-200 ${
      isActive
        ? 'text-[#176B50]'
        : 'text-[#64748B] hover:text-[#172B25]'
    }`;

  const initials = user?.full_name
    ?.split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join('')
    .toUpperCase() || 'U';

  const roleLabel = user?.role?.replace(/_/g, ' ') || 'User';

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-[#E8EDE9]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 xl:px-12">

        <div className="h-[74px] flex items-center justify-between">

          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-3 shrink-0"
            aria-label="FundMyFacility home"
          >
            <div className="w-[41px] h-[41px] flex items-center justify-center bg-[#176B50] rounded-[11px]">
              <HeartHandshake
                size={22}
                strokeWidth={1.9}
                className="text-white"
              />
            </div>

            <div className="leading-none">
              <div className="text-[21px] font-extrabold tracking-[-1px] text-[#172B25]">
                FundMy<span className="text-[#176B50]">Facility</span>
              </div>
              <div className="mt-[6px] text-[9px] font-semibold tracking-[1.65px] uppercase text-[#8B9A93]">
                Healthcare. Accountability.
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center h-full gap-8 xl:gap-9">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={navClass}
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#176B50]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-5">

            {user ? (
              <div className="relative" ref={profileRef}>

                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  aria-expanded={profileOpen}
                  className={`flex items-center gap-3 pl-2 pr-1 py-1 rounded-lg transition-colors ${
                    profileOpen ? 'bg-[#F3F7F4]' : 'hover:bg-[#F6F8F6]'
                  }`}
                >
                  <div className="w-[37px] h-[37px] rounded-full bg-[#E6F1EB] text-[#176B50] flex items-center justify-center text-[12px] font-bold">
                    {initials}
                  </div>

                  <div className="text-left max-w-[135px]">
                    <p className="text-[12px] font-bold text-[#253A31] truncate">
                      {user.full_name}
                    </p>
                    <p className="text-[10px] font-medium text-[#89968F] mt-1">
                      {roleLabel}
                    </p>
                  </div>

                  <ChevronDown
                    size={15}
                    className={`ml-1 text-[#89968F] transition-transform duration-200 ${
                      profileOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {profileOpen && (
                  <div className="absolute top-[calc(100%+13px)] right-0 w-[255px] bg-white border border-[#E8EDE9] shadow-[0_12px_40px_rgba(15,40,25,0.10)] rounded-xl p-2 z-50">

                    <div className="px-3 py-3 border-b border-[#EDF1EE] mb-2">
                      <p className="text-[13px] font-bold text-[#253A31] truncate">
                        {user.full_name}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-[#8B9991] mt-1">
                        {roleLabel}
                      </p>
                    </div>

                    {isGovernanceUser && (
                      <Link
                        to="/governance"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-3 py-3 rounded-lg text-[12px] font-semibold text-[#52645A] hover:bg-[#F1F6F2] hover:text-[#176B50] transition"
                      >
                        <LayoutDashboard size={16} />
                        Governance Portal
                      </Link>
                    )}

                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-[12px] font-semibold text-[#C14D4D] hover:bg-[#FFF4F3] transition"
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-[13px] font-semibold text-[#52645A] hover:text-[#176B50] transition-colors"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 bg-[#176B50] hover:bg-[#12573F] text-white text-[12px] font-bold px-[19px] py-[11px] rounded-lg transition-colors duration-200"
                >
                  Get Started
                  <ArrowUpRight size={15} />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-[#E8EDE9] text-[#344A3F] hover:bg-[#F5F8F5] transition"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div className="lg:hidden absolute top-full left-0 w-full bg-white border-t border-[#EDF1EE] border-b border-[#E8EDE9] shadow-[0_15px_30px_rgba(15,40,25,0.07)]">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-5">

            <div className="mb-3 px-3">
              <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#9AA69F]">
                Navigation
              </span>
            </div>

            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-3.5 rounded-lg text-[13px] font-semibold transition ${
                      isActive
                        ? 'bg-[#EDF5EF] text-[#176B50]'
                        : 'text-[#64746A] hover:bg-[#F7F9F7]'
                    }`
                  }
                >
                  {item.label}
                  <ArrowUpRight size={15} className="opacity-40" />
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-[#EDF1EE] mt-5 pt-5">
              {user ? (
                <div>
                  <div className="flex items-center gap-3 px-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-[#E6F1EB] text-[#176B50] flex items-center justify-center text-sm font-bold">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#253A31] truncate">
                        {user.full_name}
                      </p>
                      <p className="text-[10px] font-medium text-[#89968F] mt-1">
                        {roleLabel}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-[12px] font-bold text-[#C14D4D] hover:bg-[#FFF4F3] transition"
                  >
                    <LogOut size={16} />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    className="flex items-center justify-center py-3 border border-[#DDE6DF] rounded-lg text-[12px] font-bold text-[#52645A]"
                  >
                    Sign in
                  </Link>

                  <Link
                    to="/register"
                    className="flex items-center justify-center py-3 bg-[#176B50] rounded-lg text-[12px] font-bold text-white"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-[#EDF1EE] flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wide text-[#9AA69F]">
                FundMyFacility
              </span>
              <span className="text-[10px] text-[#9AA69F]">
                Healthcare. Accountability.
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
