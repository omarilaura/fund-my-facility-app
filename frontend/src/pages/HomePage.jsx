import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FaSearch,
  FaHeartbeat,
  FaHospitalAlt,
  FaStethoscope,
  FaBaby,
  FaArrowRight,
  FaCheckCircle,
  FaHandHoldingMedical,
  FaBoxOpen,
  FaChevronLeft,
  FaChevronRight,
} from 'react-icons/fa';
import api from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';

function formatRelativeTime(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function FeaturedFacilityCard({ facility }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(facility.image_url) && !imgError;

  return (
    <Link
      to={`/facilities/${facility.id}`}
      className="group bg-white rounded-2xl border border-slate-200/90 p-5 hover:shadow-md hover:border-[#1B7A5E]/50 transition flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#145C47] bg-[#EBF5F1] px-2.5 py-1 rounded-lg w-fit">
          <FaHospitalAlt className="w-3.5 h-3.5 mr-1.5 text-[#1B7A5E]" />
          {facility.county_name} County
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl border border-slate-200/90 bg-[#EBF5F1] overflow-hidden shrink-0 flex items-center justify-center">
            {showImage ? (
              <img
                src={facility.image_url}
                alt={facility.name}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <FaHospitalAlt className="w-4 h-4 text-[#1B7A5E]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900 group-hover:text-[#145C47] transition-colors text-base leading-snug">
              {facility.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {facility.facility_type_display}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex justify-between text-xs font-semibold mb-1.5">
          <span className="text-slate-500 flex items-center gap-1">
            <FaHandHoldingMedical className="w-3.5 h-3.5 text-[#1B7A5E]" /> Readiness
          </span>
          <span className="text-slate-900 font-mono">{facility.readiness_score}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1B7A5E] rounded-full transition-all duration-300"
            style={{ width: `${facility.readiness_score}%` }}
          />
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [allCounties, setAllCounties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [recentContributions, setRecentContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroImgError, setHeroImgError] = useState(false);

  const [selectedCounty, setSelectedCounty] = useState('');
  const [selectedSubCounty, setSelectedSubCounty] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  // Carousel state & refs
  const carouselRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      api.get('/facilities/counties/'),
      api.get('/facilities/departments/'),
      api.get('/facilities/', { params: { page_size: 200 } }),
      api
        .get('/contributions/ledger/', { params: { page_size: 12 } })
        .catch(() => ({ data: [] })),
    ])
      .then(([countiesRes, deptsRes, facilitiesRes, ledgerRes]) => {
        if (!active) return;
        setAllCounties(countiesRes.data.results || countiesRes.data);
        setDepartments(deptsRes.data.results || deptsRes.data);
        setFacilities(facilitiesRes.data.results || facilitiesRes.data);

        const rows = ledgerRes.data?.results || ledgerRes.data || [];
        const validTopRecent = (Array.isArray(rows) ? rows : [])
          .filter((item) => {
            const st = String(item.status || '').toUpperCase();
            return (
              !st.includes('FAIL') &&
              !st.includes('CANCEL') &&
              !st.includes('REJECT') &&
              !st.includes('EXPIRED')
            );
          })
          .slice(0, 10);

        setRecentContributions(validTopRecent);
      })
      .catch((err) => console.error('Failed to load discovery data:', err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Auto-advance carousel every 4 seconds unless hovered
  useEffect(() => {
    if (recentContributions.length <= 1 || isCarouselPaused) return;

    const timer = setInterval(() => {
      const container = carouselRef.current;
      if (!container) return;

      const maxScroll = container.scrollWidth - container.clientWidth;
      if (maxScroll <= 0) return;

      if (container.scrollLeft >= maxScroll - 8) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: 264, behavior: 'smooth' });
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [recentContributions.length, isCarouselPaused]);

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container) return;
    const cardStep = 264; // 252px card width + 12px gap
    const index = Math.round(container.scrollLeft / cardStep);
    setActiveSlide(Math.min(Math.max(0, index), recentContributions.length - 1));
  };

  const scrollCarousel = (direction) => {
    const container = carouselRef.current;
    if (!container) return;
    const cardStep = 264;
    container.scrollBy({
      left: direction === 'next' ? cardStep : -cardStep,
      behavior: 'smooth',
    });
  };

  const jumpToSlide = (index) => {
    const container = carouselRef.current;
    if (!container) return;
    container.scrollTo({
      left: index * 264,
      behavior: 'smooth',
    });
  };

  const registeredCounties = useMemo(() => {
    const registeredCountyIds = new Set(
      facilities
        .map((f) => (f.county != null ? String(f.county) : null))
        .filter(Boolean)
    );

    const registeredCountyNames = new Set(
      facilities
        .map((f) => (f.county_name ? String(f.county_name).toLowerCase() : null))
        .filter(Boolean)
    );

    return allCounties.filter(
      (c) =>
        registeredCountyIds.has(String(c.id)) ||
        registeredCountyNames.has(String(c.name || '').toLowerCase())
    );
  }, [allCounties, facilities]);

  const featuredFacilities = useMemo(() => facilities.slice(0, 4), [facilities]);

  const currentCountyObj = registeredCounties.find(
    (c) => String(c.id) === String(selectedCounty)
  );
  const subCounties = currentCountyObj ? currentCountyObj.sub_counties || [] : [];

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCounty) params.set('county', selectedCounty);
    if (selectedSubCounty) params.set('sub_county', selectedSubCounty);
    if (selectedType) params.set('facility_type', selectedType);
    if (selectedDept) params.set('department', selectedDept);
    navigate(`/explore?${params.toString()}`);
  };

  const departmentHighlights = [
    {
      title: 'Emergency A&E / ER',
      subtitle: 'Trauma & triage support',
      icon: FaHeartbeat,
      iconBg: 'bg-red-50 text-red-600',
    },
    {
      title: 'Maternity OB/GYN',
      subtitle: 'Delivery & newborn care',
      icon: FaBaby,
      iconBg: 'bg-[#EBF5F1] text-[#1B7A5E]',
    },
    {
      title: 'Surgery & Theatre',
      subtitle: 'Operating room equipment',
      icon: FaStethoscope,
      iconBg: 'bg-sky-50 text-sky-700',
    },
    {
      title: 'Registered Counties & Wards',
      subtitle: 'Verified KMFL facilities',
      icon: FaHospitalAlt,
      iconBg: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      {/* Hide native scrollbar on carousel track */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Hero Banner with Left-Faded Image Blending Into Green */}
      <section className="relative overflow-hidden bg-[#145E48] text-white border-b border-[#114f3c]">
        {/* Desktop Right-Side Image with Seamless Left Dissolve */}
        {!heroImgError && (
          <div className="hidden lg:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
            <img
              src="/images/image3.jpg"
              alt="FundMyFacility healthcare professionals supporting community wards"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover object-top"
            />
            <div
              className="absolute inset-0 z-10"
              style={{
                background:
                  'linear-gradient(90deg, #145E48 0%, rgba(20,94,72,0.94) 22%, rgba(20,94,72,0.42) 56%, rgba(20,94,72,0.10) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 h-16 z-10 bg-gradient-to-t from-[#125440]/55 to-transparent" />
          </div>
        )}

        {/* Mobile/Tablet Subtle Background Tint */}
        {!heroImgError && (
          <div className="lg:hidden absolute inset-0 z-0 pointer-events-none">
            <img
              src="/images/image3.jpg"
              alt=""
              aria-hidden="true"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover object-center opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#125440] via-[#145E48]/95 to-[#1B7A5E]/85" />
          </div>
        )}

        {/* Foreground Content */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 pt-11 pb-8 md:pt-14 md:pb-10">
          <div className="max-w-2xl space-y-5">
            <div className="space-y-2.5">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.14] tracking-tight">
                Fund the ward your neighbors are waiting in.
              </h1>
              <p className="text-sm sm:text-base text-emerald-50/90 max-w-xl leading-relaxed">
                Pick a county, facility, and clinical department. Donate directly via M-Pesa or pledge verified medical equipment with full public ledger tracking.
              </p>
            </div>

            {/* Compact Filter Bar */}
            <form
              onSubmit={handleSearch}
              className="bg-white text-slate-800 rounded-xl shadow-lg border border-white/60 p-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-stretch"
            >
              <div className="lg:col-span-3 px-2.5 py-1.5 border-b sm:border-b-0 sm:border-r border-slate-200/80 flex flex-col justify-center">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  County
                </label>
                <select
                  value={selectedCounty}
                  onChange={(e) => {
                    setSelectedCounty(e.target.value);
                    setSelectedSubCounty('');
                  }}
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none py-0.5 cursor-pointer"
                >
                  <option value="">Counties</option>
                  {registeredCounties.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 px-2.5 py-1.5 border-b sm:border-b-0 lg:border-r border-slate-200/80 flex flex-col justify-center">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Sub-County
                </label>
                <select
                  value={selectedSubCounty}
                  onChange={(e) => setSelectedSubCounty(e.target.value)}
                  disabled={!selectedCounty}
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent disabled:text-slate-400 focus:outline-none py-0.5 cursor-pointer"
                >
                  <option value="">All Sub-Counties</option>
                  {subCounties.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 px-2.5 py-1.5 border-b sm:border-b-0 sm:border-r border-slate-200/80 flex flex-col justify-center">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Facility Type
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none py-0.5 cursor-pointer"
                >
                  <option value="">All Levels</option>
                  <option value="NATIONAL_REFERRAL">National Referral (L6)</option>
                  <option value="COUNTY_REFERRAL">County Referral (L5)</option>
                  <option value="SUB_COUNTY_HOSPITAL">Sub-County Hospital (L4)</option>
                  <option value="HEALTH_CENTER">Health Centre (L3)</option>
                  <option value="DISPENSARY">Dispensary (L2)</option>
                </select>
              </div>

              <div className="lg:col-span-2 px-2.5 py-1.5 flex flex-col justify-center">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Department
                </label>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none py-0.5 cursor-pointer"
                >
                  <option value="">All 14 Depts</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="lg:col-span-2 w-full min-h-[42px] px-3.5 rounded-lg bg-[#1B7A5E] hover:bg-[#145C47] text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
              >
                <FaSearch className="w-3.5 h-3.5" /> Search
              </button>
            </form>
          </div>

          {/* Recent Payments & Pledges Carousel */}
          {recentContributions.length > 0 && (
            <div
              className="mt-7 pt-5 border-t border-white/15"
              onMouseEnter={() => setIsCarouselPaused(true)}
              onMouseLeave={() => setIsCarouselPaused(false)}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Recent Payments &amp; Pledges
                </span>

                <div className="flex items-center gap-2">
                  <Link
                    to="/transparency"
                    className="text-[11px] font-semibold text-emerald-100 hover:text-white inline-flex items-center gap-1 mr-1 transition"
                  >
                    Live Ledger <FaArrowRight className="w-2.5 h-2.5" />
                  </Link>

                  {recentContributions.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollCarousel('prev')}
                        aria-label="Previous recent contributions"
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <FaChevronLeft className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel('next')}
                        aria-label="Next recent contributions"
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
                      >
                        <FaChevronRight className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Scroll-Snap Carousel Track */}
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
              >
                {recentContributions.map((item) => {
                  const amount = Number(item.amount_kes || 0);
                  const isCashPayment = amount > 0;

                  return (
                    <Link
                      key={item.id}
                      to="/transparency"
                      className="w-[252px] shrink-0 snap-start rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/15 px-3.5 py-2.5 transition flex flex-col justify-between gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                          {isCashPayment ? (
                            <FaCheckCircle className="w-3 h-3 text-emerald-300 shrink-0" />
                          ) : (
                            <FaBoxOpen className="w-3 h-3 text-amber-300 shrink-0" />
                          )}
                          <span className="truncate">
                            {item.donor_display_name || 'Community Donor'}
                          </span>
                        </span>
                        <span className="text-[10px] text-emerald-100/80 shrink-0">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-emerald-100/90 truncate">
                          {item.facility_name}
                        </span>
                        <span
                          className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] shrink-0 ${
                            isCashPayment
                              ? 'bg-emerald-400/20 text-emerald-200'
                              : 'bg-amber-400/20 text-amber-200'
                          }`}
                        >
                          {isCashPayment
                            ? `KES ${amount.toLocaleString()}`
                            : `${item.equipment_quantity || 1}x Pledge`}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Carousel Pagination Dots */}
              {recentContributions.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-2.5">
                  {recentContributions.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        activeSlide === idx
                          ? 'w-5 bg-emerald-300'
                          : 'w-1.5 bg-white/30 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Top Department Needs Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-3">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-base font-bold text-slate-900">Top Department Needs</h2>
          <Link
            to="/transparency"
            className="text-xs font-semibold text-[#1B7A5E] hover:underline inline-flex items-center gap-1"
          >
            Public Ledger <FaArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {departmentHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to="/explore"
                className="group bg-white rounded-xl border border-slate-200/90 p-3.5 hover:border-[#1B7A5E]/50 hover:shadow-xs transition flex items-center gap-3"
              >
                <div
                  className={`w-9 h-9 rounded-lg ${item.iconBg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#145C47] transition-colors">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Facilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Verified Public Healthcare Facilities</h2>
            <p className="text-sm text-slate-500">
              Select a facility to inspect department readiness and active equipment gaps.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-[#1B7A5E] hover:underline inline-flex items-center gap-1"
          >
            View all <FaArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 min-h-[210px] flex flex-col items-center justify-center gap-3 p-8">
            <LoadingSpinner size="md" />
            <p className="text-xs font-medium text-slate-500">
              Loading verified healthcare facilities...
            </p>
          </div>
        ) : featuredFacilities.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center text-xs text-slate-500">
            No verified healthcare facilities registered yet.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredFacilities.map((facility) => (
              <FeaturedFacilityCard key={facility.id} facility={facility} />
            ))}
          </div>
        )}
      </section>
      <Footer/>
    </div>
  );
}
