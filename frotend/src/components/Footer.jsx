import { Link } from 'react-router-dom';
import {
  HeartHandshake,
  ArrowUpRight,
  MapPin,
  Mail,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  const isGovernanceUser =
    user && ['COUNTY_OFFICER', 'FACILITY'].includes(user.role);

  const platformLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore Hospitals', path: '/explore' },
    { label: 'Community Impact', path: '/impact' },
    { label: 'Public Transparency Ledger', path: '/transparency' },
  ];

  const facilityLinks = [
    { label: 'National Referral (L6)', path: '/explore?facility_type=NATIONAL_REFERRAL' },
    { label: 'County Referral (L5)', path: '/explore?facility_type=COUNTY_REFERRAL' },
    { label: 'Sub-County Hospital (L4)', path: '/explore?facility_type=SUB_COUNTY_HOSPITAL' },
    { label: 'Health Centres & Dispensaries', path: '/explore?facility_type=HEALTH_CENTER' },
  ];

  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#F7FAF8] border-t border-[#DCE5DF] text-[#52645A]">      
      {/* Main Footer Grid */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 xl:px-12 py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Column 1: Brand & Mission */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-3"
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

            <p className="text-[13px] leading-relaxed text-[#64748B] max-w-sm">
              Connecting Kenyan communities, chamas, and institutional partners directly to verified ward needs across public hospitals—backed by M-Pesa receipt tracking and county oversight.
            </p>

            <div className="pt-1 space-y-1.5 text-[12px] text-[#64748B]">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-[#176B50] shrink-0" />
                <span>Serving Health Facilities Across Kenya</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-[#176B50] shrink-0" />
                <a
                  href="mailto:support@fundmyfacility.co.ke"
                  className="hover:text-[#176B50] transition-colors"
                >
                  support@fundmyfacility.co.ke
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Platform */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#172B25]">
              Platform
            </h3>
            <ul className="space-y-2.5">
              {platformLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-[13px] font-medium text-[#64748B] hover:text-[#176B50] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Browse by Facility Level */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#172B25]">
              Facility Directory
            </h3>
            <ul className="space-y-2.5">
              {facilityLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-[13px] font-medium text-[#64748B] hover:text-[#176B50] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Governance & Account */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#172B25]">
              Governance
            </h3>
            <ul className="space-y-2.5">
              {isGovernanceUser ? (
                <li>
                  <Link
                    to="/governance"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#176B50] hover:text-[#12573F] transition-colors"
                  >
                    Governance Portal
                    <ArrowUpRight size={14} />
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="text-[13px] font-medium text-[#64748B] hover:text-[#176B50] transition-colors"
                    >
                      Officer / Facility Sign in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="text-[13px] font-medium text-[#64748B] hover:text-[#176B50] transition-colors"
                    >
                      Register Account
                    </Link>
                  </li>
                </>
              )}
            </ul>

            <div className="pt-2">
              <Link
                to="/explore"
                className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto bg-[#176B50] hover:bg-[#12573F] text-white text-[12px] font-bold px-4 py-2.5 rounded-lg transition-colors"
              >
                Support a Ward
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & System Bar */}
      <div className="border-t border-[#E3ECE6] bg-[#F1F6F3]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 xl:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#89968F]">
          <p>
            © {currentYear} <span className="font-semibold text-[#253A31]">FundMyFacility</span>. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-medium">
            <span>KMFL Public Health Directory</span>
            <span className="hidden sm:inline text-[#C9D6CE]">•</span>
            <span>M-Pesa Daraja Verified</span>
            <span className="hidden sm:inline text-[#C9D6CE]">•</span>
            <span>County Transparency Standard</span>
          </div>
        </div>
      </div>
    </footer>
  );
}