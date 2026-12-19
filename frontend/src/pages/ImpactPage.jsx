import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, Building2, PackageCheck, Printer } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import LoadingSpinner from '../components/LoadingSpinner';

const STATUS_STYLES = {
  PAID: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
  PLEDGED: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
  PENDING: 'bg-amber-50 text-amber-700 border border-amber-200/70',
  FAILED: 'bg-red-50 text-red-700 border border-red-200/70',
};

export default function ImpactPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/contributions/my-impact/')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f4f7f6] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/90 p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Your Donor Impact Journey</h1>
          <p className="text-sm text-slate-600">
            Log in to view your M-Pesa digital receipts, facilities supported, and equipment delivery updates.
          </p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-sm font-semibold transition"
          >
            Log In to View Impact
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Sidebar />

        <main className="lg:pl-72 min-w-0 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Welcome Back, {user.full_name} — Your Impact Journey
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Every shilling and equipment pledge tracked from M-Pesa confirmation to hospital ward delivery.
            </p>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 min-h-[240px] flex flex-col items-center justify-center gap-3 p-8">
              <LoadingSpinner size="md" />
              <p className="text-xs font-medium text-slate-500">
                Loading your impact metrics...
              </p>
            </div>
          ) : (
            <>
              {/* KPI Summary Cards */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Total Given
                  </p>
                  <p className="text-2xl font-extrabold text-[#1B7A5E] mt-1 font-mono">
                    KES {Number(data?.summary?.total_given_kes || 0).toLocaleString()}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Facilities Supported
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
                    {data?.summary?.facilities_supported || 0}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Equipment Pledges
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
                    {data?.summary?.equipment_pledges || 0}
                  </p>
                </div>
              </div>

              {/* Contribution Timeline & Digital Receipts */}
              <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100">
                <div className="p-5 flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Contribution &amp; Receipt History</h2>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B7A5E] hover:underline cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> Print Statement
                  </button>
                </div>

                {data?.contributions?.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No contributions yet.{' '}
                    <Link to="/explore" className="text-[#1B7A5E] font-semibold underline">
                      Support a hospital department
                    </Link>
                  </div>
                ) : (
                  data?.contributions?.map((item) => {
                    const badgeClass =
                      STATUS_STYLES[item.status] ||
                      'bg-slate-100 text-slate-700 border border-slate-200/70';

                    return (
                      <div
                        key={item.id}
                        className="p-5 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-[#EBF5F1] text-[#1B7A5E] flex items-center justify-center shrink-0">
                            {item.contribution_type === 'EQUIPMENT_PLEDGE' ? (
                              <PackageCheck className="w-5 h-5" />
                            ) : (
                              <Receipt className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">
                              {item.contribution_type === 'EQUIPMENT_PLEDGE'
                                ? `${item.equipment_quantity}x ${item.equipment_description} to ${item.department_name}`
                                : `KES ${Number(item.amount_kes).toLocaleString()} to ${item.department_name}`}
                            </p>
                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                              <Building2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {item.facility_name} ({item.county_name})
                              </span>
                              {item.mpesa_receipt_number && (
                                <span className="font-mono text-slate-700">
                                  &bull; Receipt: {item.mpesa_receipt_number}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${badgeClass}`}
                          >
                            {item.status}
                          </span>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(item.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}