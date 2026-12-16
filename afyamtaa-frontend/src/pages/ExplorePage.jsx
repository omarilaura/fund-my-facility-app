import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  CheckCircle2,
  Plus,
  Building2,
  Stethoscope,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import AddFacilityModal from '../components/AddFacilityModal';
import LoadingSpinner from '../components/LoadingSpinner';

const FACILITY_TYPE_OPTIONS = [
  { value: '', label: 'All Facility Levels' },
  { value: 'NATIONAL_REFERRAL', label: 'National Referral (L6)' },
  { value: 'COUNTY_REFERRAL', label: 'County Referral (L5)' },
  { value: 'SUB_COUNTY_HOSPITAL', label: 'Sub-County Hospital (L4)' },
  { value: 'HEALTH_CENTER', label: 'Health Centre (L3)' },
  { value: 'DISPENSARY', label: 'Dispensary (L2)' },
];

function FacilityCard({ facility }) {
  const [imgError, setImgError] = useState(false);
  const readiness = Math.min(
    100,
    Math.max(0, Number(facility.readiness_score || 0))
  );
  const showImage = Boolean(facility.image_url) && !imgError;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between hover:shadow-md hover:border-[#1B7A5E]/45 transition">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#145C47] bg-[#EBF5F1] px-2.5 py-1 rounded-lg">
            <MapPin className="w-3.5 h-3.5 text-[#1B7A5E]" />
            {facility.county_name}
          </span>

          {facility.is_verified && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" /> Verified
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl border border-slate-200/90 bg-[#EBF5F1] overflow-hidden shrink-0 flex items-center justify-center">
            {showImage ? (
              <img
                src={facility.image_url}
                alt={facility.name}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="w-5 h-5 text-[#1B7A5E]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-slate-900 group-hover:text-[#145C47] transition-colors text-base leading-snug">
              {facility.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {facility.sub_county_name} &bull; {facility.facility_type_display}
            </p>
          </div>
        </div>

        {facility.description && (
          <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
            {facility.description}
          </p>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 space-y-3.5">
        <div>
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span className="text-slate-500">Ward Readiness</span>
            <span className="text-[#145C47] font-mono">{readiness}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1B7A5E] rounded-full transition-all duration-300"
              style={{ width: `${readiness}%` }}
            />
          </div>
        </div>

        <Link
          to={`/facilities/${facility.id}`}
          className="w-full py-2.5 px-3.5 rounded-xl bg-[#EBF5F1] text-[#145C47] hover:bg-[#1B7A5E] hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
        >
          Inspect 14 Departments
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}

export default function ExplorePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [counties, setCounties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const county = searchParams.get('county') || '';
  const subCounty = searchParams.get('sub_county') || '';
  const facilityType = searchParams.get('facility_type') || '';
  const department = searchParams.get('department') || '';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    Promise.all([
      api.get('/facilities/counties/'),
      api.get('/facilities/departments/'),
    ])
      .then(([cRes, dRes]) => {
        setCounties(cRes.data.results || cRes.data);
        setDepartments(dRes.data.results || dRes.data);
      })
      .catch((err) => console.error('Failed to load filter options:', err));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = {};
    if (county) params.county = county;
    if (subCounty) params.sub_county = subCounty;
    if (facilityType) params.facility_type = facilityType;
    if (department) params.department = department;
    if (search) params.search = search;

    api
      .get('/facilities/', { params })
      .then((res) => {
        if (active) {
          setFacilities(res.data.results || res.data);
        }
      })
      .catch((err) => console.error('Failed to load facilities:', err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [county, subCounty, facilityType, department, search]);

  const selectedCountyObj = useMemo(
    () => counties.find((c) => String(c.id) === String(county)),
    [counties, county]
  );

  const subCounties = selectedCountyObj?.sub_counties || [];

  const activeFilterCount = [
    county,
    subCounty,
    facilityType,
    department,
    search,
  ].filter(Boolean).length;

  const avgReadiness = useMemo(() => {
    if (!facilities.length) return 0;
    const total = facilities.reduce(
      (sum, item) => sum + Number(item.readiness_score || 0),
      0
    );
    return Math.round(total / facilities.length);
  }, [facilities]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === 'county') {
      next.delete('sub_county');
    }
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handleFacilityCreated = (createdFacility) => {
    setFacilities((prev) => [createdFacility, ...prev]);
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Sidebar />

        <main className="lg:pl-72 min-w-0 space-y-5">
          {/* Sticky Top Controls: Header + Search/Filter Strip */}
          <div className="lg:sticky lg:top-24 z-10 space-y-4 bg-[#f4f7f6] pb-1">
            {/* Page Header */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1B7A5E]">
                  <Building2 className="w-3.5 h-3.5" /> Public Health Directory
                </div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  Find a Facility Near You
                </h1>
                <p className="text-sm text-slate-500">
                  Explore verified hospitals, health centres, and dispensaries across all 14 clinical departments.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset ({activeFilterCount})
                  </button>
                )}

                {user?.is_superuser && (
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Hospital
                  </button>
                )}
              </div>
            </div>

            {/* Search & Quick Filter Strip */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3.5">
              <div className="grid md:grid-cols-12 gap-3">
                <div className="md:col-span-6 relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => updateFilter('search', e.target.value)}
                    placeholder="Search hospital, health centre, or dispensary by name..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 transition"
                  />
                </div>

                <div className="md:col-span-3">
                  <select
                    value={county}
                    onChange={(e) => updateFilter('county', e.target.value)}
                    aria-label="Filter by county"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 cursor-pointer"
                  >
                    <option value="">All Counties</option>
                    {counties.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <select
                    value={subCounty}
                    onChange={(e) => updateFilter('sub_county', e.target.value)}
                    disabled={!county || subCounties.length === 0}
                    aria-label="Filter by sub-county"
                    className="w-full rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-400 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 cursor-pointer"
                  >
                    <option value="">
                      {!county
                        ? 'Select County First'
                        : subCounties.length === 0
                        ? 'No Sub-Counties'
                        : 'All Sub-Counties'}
                    </option>
                    {subCounties.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Facility Level Pills + Live Summary */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FACILITY_TYPE_OPTIONS.map((opt) => {
                    const active = facilityType === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => updateFilter('facility_type', opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[#1B7A5E] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>
                    Showing{' '}
                    <strong className="font-bold text-slate-900 font-mono">
                      {facilities.length}
                    </strong>{' '}
                    {facilities.length === 1 ? 'facility' : 'facilities'}
                  </span>
                  {facilities.length > 0 && (
                    <span>
                      Avg Readiness:{' '}
                      <strong className="font-bold text-[#1B7A5E] font-mono">
                        {avgReadiness}%
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Content Grid: Sticky Department Rail + Scrollable 2x2 Facility Cards */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Clinical Department Selector Card */}
            <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[22.5rem] bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-[#1B7A5E]" /> Clinical Wards
                </span>
                {department && (
                  <button
                    type="button"
                    onClick={() => updateFilter('department', '')}
                    className="text-[11px] font-semibold text-[#1B7A5E] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => updateFilter('department', '')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition flex items-center justify-between cursor-pointer ${
                    !department
                      ? 'bg-[#EBF5F1] text-[#145C47] font-bold'
                      : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span>All 14 Departments</span>
                </button>

                {departments.map((d) => {
                  const isSelected = String(department) === String(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateFilter('department', String(d.id))}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs transition flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-[#EBF5F1] text-[#145C47] font-bold'
                          : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="truncate">{d.name}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Facilities Results Grid */}
            <div className="lg:col-span-8 xl:col-span-9">
              {loading ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 h-[560px] flex flex-col items-center justify-center gap-3 p-8">
                  <LoadingSpinner size="md" />
                  <p className="text-xs font-medium text-slate-500">
                    Loading healthcare facilities...
                  </p>
                </div>
              ) : facilities.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EBF5F1] text-[#1B7A5E] flex items-center justify-center mx-auto">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <p className="font-bold text-slate-900 text-base">
                    No facilities matched your current filters
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    Try adjusting the county, facility level, clinical department, or search keyword.
                  </p>
                  <div className="pt-1 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      Clear Filters
                    </button>
                    {user?.is_superuser && (
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Hospital
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[580px] overflow-y-auto pr-1.5">
                  {facilities.map((facility) => (
                    <FacilityCard key={facility.id} facility={facility} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <AddFacilityModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        counties={counties}
        onCreated={handleFacilityCreated}
      />
    </div>
  );
}