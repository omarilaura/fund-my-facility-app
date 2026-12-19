import { useState, useEffect, useMemo } from 'react';
import { Download, ChevronLeft, ChevronRight, CheckCheckIcon } from 'lucide-react';
import api from '../api/client';
import Sidebar from '../components/Sidebar';
import LoadingSpinner from '../components/LoadingSpinner';

const PAGE_SIZE = 10;
const PIE_COLORS = [
  '#1B7A5E',
  '#D97706',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#0D9488',
  '#EA580C',
  '#4F46E5',
];

function getStatusBadgeStyle(status) {
  const normalized = String(status || '').toUpperCase();

  if (
    normalized.includes('PAID') ||
    normalized.includes('COMPLETE') ||
    normalized.includes('SUCCESS') ||
    normalized.includes('VERIFIED') ||
    normalized.includes('DELIVERED')
  ) {
    return 'bg-emerald-200/80 text-emerald-700 border border-emerald-200/80';
  }

  if (
    normalized.includes('FAIL') ||
    normalized.includes('CANCEL') ||
    normalized.includes('DECLIN') ||
    normalized.includes('REJECT') ||
    normalized.includes('EXPIRED')
  ) {
    return 'bg-red-200/80 text-red-700 border border-red-200/80';
  }

  // PLEDGED, PENDING, PENDING_PAYMENT
  return 'bg-amber-200/80 text-amber-800 border border-amber-200/80';
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DepartmentPieChart({ items }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const total = useMemo(
    () => items.reduce((acc, item) => acc + Number(item.value || 0), 0),
    [items]
  );

  const slices = useMemo(() => {
    if (!total) return [];
    let cumulativeAngle = -90;
    const radius = 58;
    const cx = 72;
    const cy = 72;

    return items.map((item, idx) => {
      const value = Number(item.value || 0);
      const pct = Math.round((value / total) * 1000) / 10;
      const sweepAngle = (value / total) * 360;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + sweepAngle;
      cumulativeAngle = endAngle;

      const startRad = (startAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const x1 = cx + radius * Math.cos(startRad);
      const y1 = cy + radius * Math.sin(startRad);
      const x2 = cx + radius * Math.cos(endRad);
      const y2 = cy + radius * Math.sin(endRad);
      const largeArcFlag = sweepAngle > 180 ? 1 : 0;

      const isFullCircle = sweepAngle >= 359.99;
      const pathData = isFullCircle
        ? `M ${cx - radius}, ${cy} a ${radius},${radius} 0 1,0 ${radius * 2},0 a ${radius},${radius} 0 1,0 -${radius * 2},0`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

      return {
        ...item,
        value,
        pct,
        pathData,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      };
    });
  }, [items, total]);

  if (!items.length || total <= 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400">
        No department distribution data yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
      <div className="relative shrink-0">
        <svg
          width="144"
          height="144"
          viewBox="0 0 144 144"
          role="img"
          aria-label="Donors by Department chart"
        >
          {slices.map((slice, idx) => (
            <path
              key={slice.label}
              d={slice.pathData}
              fill={slice.color}
              stroke="#ffffff"
              strokeWidth="2"
              className="transition-opacity cursor-pointer"
              style={{
                opacity: hoveredIndex === null || hoveredIndex === idx ? 1 : 0.45,
              }}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
          ))}
        </svg>
      </div>

      <div className="flex-1 w-full space-y-2">
        {slices.map((slice, idx) => (
          <div
            key={slice.label}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded-lg transition ${
              hoveredIndex === idx ? 'bg-slate-50' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="font-medium text-slate-700 truncate">{slice.label}</span>
              <span className="text-slate-400 font-mono text-[11px]">
                {Math.round(slice.pct)}%
              </span>
            </div>
            <span className="font-semibold text-slate-900 font-mono shrink-0">
              KES {slice.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DonationsBarChart({ months }) {
  const maxVal = useMemo(
    () => Math.max(1, ...months.map((m) => Number(m.amount || 0))),
    [months]
  );

  if (!months.length) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400">
        No monthly donation history yet.
      </div>
    );
  }

  return (
    <div className="pt-3">
      <div className="h-44 flex items-end justify-between gap-2.5 px-1 pt-6 border-b border-slate-200">
        {months.map((m) => {
          const amount = Number(m.amount || 0);
          const heightPct = Math.max(6, Math.round((amount / maxVal) * 100));
          return (
            <div
              key={m.label}
              className="flex-1 flex flex-col items-center justify-end h-full group relative"
            >
              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono font-semibold text-[#145C47] mb-1 whitespace-nowrap">
                {amount >= 1000 ? `${Math.round(amount / 1000)}k` : amount}
              </span>
              <div
                className="w-full max-w-[34px] rounded-t-md bg-[#1B7A5E] group-hover:bg-[#145C47] transition-all"
                style={{ height: `${heightPct}%` }}
                title={`${m.label}: KES ${amount.toLocaleString()}`}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2.5 px-1 pt-2">
        {months.map((m) => (
          <span
            key={m.label}
            className="flex-1 text-center text-[10px] font-medium text-slate-500 truncate"
          >
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TransparencyPage() {
  const [ledger, setLedger] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    Promise.all([
      api.get('/contributions/ledger/', { params: { page_size: 200 } }),
      api.get('/contributions/ledger/summary/'),
    ])
      .then(([ledgerRes, summaryRes]) => {
        const rows = ledgerRes.data.results || ledgerRes.data;
        setLedger(Array.isArray(rows) ? rows : []);
        setSummary(summaryRes.data);
        setCurrentPage(1);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPages = Math.max(1, Math.ceil(ledger.length / PAGE_SIZE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedLedger = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return ledger.slice(startIndex, startIndex + PAGE_SIZE);
  }, [ledger, currentPage]);

  const startRow = ledger.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(ledger.length, currentPage * PAGE_SIZE);

  const departmentChartData = useMemo(() => {
    if (summary?.by_department?.length) {
      return summary.by_department.slice(0, 8).map((item) => ({
        label: item.facility_department__department__name || 'Department',
        value: Number(item.total_kes || 0),
      }));
    }

    const map = new Map();
    ledger.forEach((row) => {
      const key = row.department_name || 'General';
      map.set(key, (map.get(key) || 0) + Number(row.amount_kes || 0));
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [summary, ledger]);

  const monthlyChartData = useMemo(() => {
    if (summary?.by_month?.length) {
      return summary.by_month.map((item) => ({
        label: item.month || item.label,
        amount: Number(item.total_kes ?? item.amount ?? 0),
      }));
    }

    const map = new Map();
    ledger.forEach((row) => {
      const d = new Date(row.created_at);
      if (Number.isNaN(d.getTime())) return;
      const key = d.toLocaleString('en-US', { month: 'short' });
      map.set(key, (map.get(key) || 0) + Number(row.amount_kes || 0));
    });

    return Array.from(map.entries()).map(([label, amount]) => ({ label, amount }));
  }, [summary, ledger]);

  const exportCsv = () => {
    const headers = [
      'Date & Time',
      'Donor',
      'Facility',
      'County',
      'Department',
      'M-Pesa Receipt',
      'Amount (KES)',
      'Status',
    ];
    const rows = ledger.map((row) => [
      `"${formatDateTime(row.created_at)}"`,
      `"${row.donor_display_name}"`,
      `"${row.facility_name}"`,
      `"${row.county_name}"`,
      `"${row.department_name}"`,
      row.mpesa_receipt_number || 'EQUIPMENT-PLEDGE',
      row.amount_kes,
      row.status,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'fundmyfacility_Transparency_Ledger.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Sidebar />

        <main className="lg:pl-72 min-w-0 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                Public Transparency Ledger — Every Shilling Tracked
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Real-time audit log of verified M-Pesa contributions, equipment pledges, and ward deliveries.
              </p>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="px-4 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download Audited CSV Report
            </button>
          </div>

          {/* Total Tracked Banner */}
          {summary && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Verified Contributions
                </p>
                <p className="text-2xl font-extrabold text-[#1B7A5E] mt-1 font-mono">
                  KES {Number(summary.total_kes_tracked || 0).toLocaleString()}
                </p>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <CheckCheckIcon className="w-4 h-4 text-[#1B7A5E]" /> Reconciled via Safaricom Daraja API
              </p>
            </div>
          )}

          {/* Pie Chart & Bar Chart Row */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h2 className="text-sm font-bold text-slate-900">Donors by Department</h2>
              <p className="text-xs text-slate-500 mt-0.5">Distribution across clinical wards</p>
              <DepartmentPieChart items={departmentChartData} />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h2 className="text-sm font-bold text-slate-900">Donations by Month</h2>
              <p className="text-xs text-slate-500 mt-0.5">Monthly contribution trend (KES)</p>
              <DonationsBarChart months={monthlyChartData} />
            </div>
          </div>

          {/* Audit Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3.5 px-4">Date &amp; Time</th>
                    <th className="py-3.5 px-4">Donor</th>
                    <th className="py-3.5 px-4">Facility</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">M-Pesa Receipt / Pledge</th>
                    <th className="py-3.5 px-4">Amount (KES)</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="py-12 px-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-2.5">
                          <LoadingSpinner size="md" />
                          <span className="text-xs font-medium text-slate-500">Loading ledger...</span>
                        </div>
                      </td>
                    </tr>
                  ) : paginatedLedger.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-500">
                        No verified ledger transactions yet.
                      </td>
                    </tr>
                  ) : (
                    paginatedLedger.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap text-[11px]">
                          {formatDateTime(row.created_at)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {row.donor_display_name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">{row.facility_name}</td>
                        <td className="py-3.5 px-4 text-slate-700">{row.department_name}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {row.mpesa_receipt_number ||
                            `${row.equipment_quantity}x ${row.equipment_description}`}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                          {Number(row.amount_kes) > 0
                            ? Number(row.amount_kes).toLocaleString()
                            : 'Equipment'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${getStatusBadgeStyle(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            {!loading && ledger.length > 0 && (
              <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <p className="text-slate-500">
                  Showing <strong className="font-mono text-slate-800">{startRow}</strong>–
                  <strong className="font-mono text-slate-800">{endRow}</strong> of{' '}
                  <strong className="font-mono text-slate-800">{ledger.length}</strong> entries
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`min-w-[32px] h-8 px-2 rounded-lg font-mono font-semibold transition cursor-pointer ${
                        currentPage === pageNum
                          ? 'bg-[#1B7A5E] text-white'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
