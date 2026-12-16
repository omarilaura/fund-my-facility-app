import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  HeartHandshake,
  Search,
  MapPin,
  Building2,
} from 'lucide-react';
import api from '../api/client';
import Sidebar from '../components/Sidebar';
import SupportDrawer from '../components/SupportDrawer';
import LoadingSpinner from '../components/LoadingSpinner';

function formatFundedPct(raised, target) {
  if (target <= 0 || raised <= 0) return 0;
  const raw = (raised / target) * 100;
  if (raw >= 100) return 100;
  if (raw < 1) return Number(raw.toFixed(1));
  return Math.round(raw);
}

export default function FacilityPage() {
  const { id } = useParams();
  const [facility, setFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeDept, setActiveDept] = useState(null);
  const [deptSearch, setDeptSearch] = useState('');
  const [imgError, setImgError] = useState(false);

  const loadFacility = useCallback(
    ({ background = false } = {}) => {
      if (!background) {
        setLoading(true);
      }
      return api
        .get(`/facilities/${id}/`)
        .then((res) => {
          setFacility(res.data);
          setImgError(false);
          setActiveDept((prev) => {
            if (!prev) return null;
            return (
              res.data.departments?.find((d) => d.id === prev.id) || prev
            );
          });
        })
        .finally(() => {
          if (!background) {
            setLoading(false);
          }
        });
    },
    [id]
  );

  useEffect(() => {
    setActiveDept(null);
    loadFacility({ background: false });
  }, [loadFacility]);

  const handleFundingSuccess = useCallback(() => {
    loadFacility({ background: true });
  }, [loadFacility]);

  const departments = facility?.departments || [];

  const filteredDepartments = useMemo(() => {
    if (!deptSearch.trim()) return departments;
    const q = deptSearch.trim().toLowerCase();
    return departments.filter((dept) =>
      (dept.department_name || '').toLowerCase().includes(q)
    );
  }, [departments, deptSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7f6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <Sidebar />
          <main className="lg:pl-72 min-w-0">
            <div className="bg-white rounded-2xl border border-slate-200/90 min-h-[380px] flex flex-col items-center justify-center gap-3 p-8">
              <LoadingSpinner size="md" />
              <p className="text-xs font-medium text-slate-500">
                Loading facility profile...
              </p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!facility) {
    return (
      <div className="min-h-screen bg-[#f4f7f6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <Sidebar />
          <main className="lg:pl-72 min-w-0 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-sm text-red-600">
              Facility not found.
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#145C47] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Facilities
            </Link>
          </main>
        </div>
      </div>
    );
  }

  const totalFacilityTarget = departments.reduce(
    (sum, d) => sum + Number(d.target_amount || 0),
    0
  );
  const totalFacilityRaised = departments.reduce(
    (sum, d) => sum + Number(d.raised_amount || 0),
    0
  );

  const readiness =
    totalFacilityTarget > 0
      ? formatFundedPct(totalFacilityRaised, totalFacilityTarget)
      : Math.min(100, Math.max(0, Number(facility.readiness_score || 0)));

  const showProfileImage = Boolean(facility.image_url) && !imgError;

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Sidebar />

        <main className="lg:pl-72 min-w-0 space-y-6">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#145C47] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Facilities
          </Link>

          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-start gap-4 max-w-3xl">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-slate-200/90 bg-[#EBF5F1] overflow-hidden shrink-0 flex items-center justify-center">
                  {showProfileImage ? (
                    <img
                      src={facility.image_url}
                      alt={`${facility.name} profile`}
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Building2 className="w-9 h-9 text-[#1B7A5E]" />
                  )}
                </div>

                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#145C47]">
                    <span className="inline-flex items-center gap-1 bg-[#EBF5F1] px-2.5 py-1 rounded-lg">
                      <MapPin className="w-3.5 h-3.5 text-[#1B7A5E]" />
                      {facility.county_name} County &bull; {facility.sub_county_name} Sub-County
                    </span>
                    {facility.facility_type_display && (
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        {facility.facility_type_display}
                      </span>
                    )}
                    {facility.kmfl_code && (
                      <span className="font-mono text-[11px] bg-slate-50 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-lg">
                        KMFL: {facility.kmfl_code}
                      </span>
                    )}
                  </div>

                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                    {facility.name}
                  </h1>
                  {facility.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {facility.description}
                    </p>
                  )}
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-xs font-semibold shrink-0">
                <ShieldCheck className="w-4 h-4" /> County Verified Facility
              </span>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="flex justify-between text-xs sm:text-sm font-semibold mb-1.5">
                <span className="text-slate-700">Overall Facility Readiness</span>
                <span className="text-[#145C47] font-mono">{readiness}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B7A5E] rounded-full transition-all duration-300"
                  style={{ width: `${readiness}%` }}
                />
              </div>
            </div>
          </section>

          {/* Departments + Right-Side Push Drawer Layout */}
          <section className="flex flex-col-reverse lg:flex-row items-start gap-6">
            {/* Left / Main Departments Area */}
            <div className="flex-1 min-w-0 w-full space-y-4 transition-all duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  {departments.length} Clinical Departments to Support
                </h2>

                <div className="relative flex items-center w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder="Filter department..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15"
                  />
                </div>
              </div>

              <div
                className={`grid gap-4 transition-all duration-300 ${
                  activeDept
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {filteredDepartments.map((dept) => {
                  const target = Number(dept.target_amount || 0);
                  const raised = Number(dept.raised_amount || 0);
                  const pct = formatFundedPct(raised, target);
                  const isSelected = activeDept?.id === dept.id;

                  return (
                    <div
                      key={dept.id}
                      className={`bg-white rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition ${
                        isSelected
                          ? 'border-[#1B7A5E] ring-2 ring-[#1B7A5E]/15 shadow-sm'
                          : 'border-slate-200/90 hover:border-[#1B7A5E]/40'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900 text-base leading-snug">
                            {dept.department_name}
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveDept(isSelected ? null : dept)
                            }
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
                              isSelected
                                ? 'bg-[#145C47] text-white'
                                : 'bg-[#1B7A5E] hover:bg-[#145C47] text-white'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Support'}
                          </button>
                        </div>

                        {target > 0 ? (
                          <>
                            <p className="text-xs font-semibold text-slate-700 font-mono">
                              KES {raised.toLocaleString()}{' '}
                              <span className="text-slate-400 font-normal">
                                / {target.toLocaleString()}
                              </span>
                            </p>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#1B7A5E] rounded-full transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </>
                        ) : raised > 0 ? (
                          <p className="text-xs font-semibold text-[#145C47] font-mono">
                            KES {raised.toLocaleString()} raised (General Ward Support)
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400">
                            No active cash target — general ward support open.
                          </p>
                        )}

                        {dept.needs && dept.needs.length > 0 && (
                          <div className="pt-2 space-y-1.5">
                            {dept.needs.map((need) => (
                              <div
                                key={need.id}
                                className="text-xs bg-slate-50 rounded-lg p-2.5 border border-slate-100"
                              >
                                <p className="font-semibold text-slate-800">
                                  {need.title}
                                </p>
                                <p className="text-slate-500 mt-0.5 line-clamp-2">
                                  {need.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <HeartHandshake className="w-3.5 h-3.5 text-[#1B7A5E]" />{' '}
                          M-Pesa &amp; Equipment
                        </span>
                        <span className="font-mono">
                          {target > 0
                            ? `${pct}% funded`
                            : raised > 0
                            ? `KES ${raised.toLocaleString()} funded`
                            : '0% funded'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Push Drawer */}
            {activeDept && (
              <SupportDrawer
                facility={facility}
                department={activeDept}
                onClose={() => setActiveDept(null)}
                onSuccess={handleFundingSuccess}
              />
            )}
          </section>
        </main>
      </div>
    </div>
  );
}