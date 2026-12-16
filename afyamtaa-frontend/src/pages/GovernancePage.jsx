import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, PlusCircle, Building2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';

function FacilityOptionAvatar({ facility }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(facility.image_url) && !imgError;

  return (
    <span className="w-6 h-6 rounded-md bg-[#EBF5F1] border border-emerald-200/70 overflow-hidden inline-flex items-center justify-center shrink-0">
      {showImage ? (
        <img
          src={facility.image_url}
          alt={facility.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Building2 className="w-3.5 h-3.5 text-[#1B7A5E]" />
      )}
    </span>
  );
}

export default function GovernancePage() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState('');
  const [facilityDepts, setFacilityDepts] = useState([]);

  // New Need Submission state (for Facility Admins)
  const [newNeed, setNewNeed] = useState({
    facility_department: '',
    title: '',
    description: '',
    category: 'FINANCIAL',
    target_amount: '',
    quantity_needed: 1,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(() => {
    api.get('/facilities/governance/queue/?status=PENDING').then((res) => {
      setQueue(res.data.results || res.data);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    loadQueue();
    api.get('/facilities/').then((res) => {
      setFacilities(res.data.results || res.data);
    });
  }, [user, loadQueue]);

  useEffect(() => {
    if (!selectedFacilityId) {
      setFacilityDepts([]);
      return;
    }
    api.get(`/facilities/${selectedFacilityId}/`).then((res) => {
      setFacilityDepts(res.data.departments || []);
    });
  }, [selectedFacilityId]);

  const selectedFacility = facilities.find(
    (f) => String(f.id) === String(selectedFacilityId)
  );

  const handleFacilityChange = (e) => {
    setSelectedFacilityId(e.target.value);
    setNewNeed((prev) => ({ ...prev, facility_department: '' }));
  };

  const handleDecision = async (needId, decision) => {
    await api.post(`/facilities/needs/${needId}/decision/`, { decision });
    loadQueue();
  };

  const handleCreateNeed = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/facilities/needs/', newNeed);
      setNewNeed({
        facility_department: '',
        title: '',
        description: '',
        category: 'FINANCIAL',
        target_amount: '',
        quantity_needed: 1,
      });
      loadQueue();
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f4f7f6] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/90 p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Governance Portal Access</h1>
          <p className="text-sm text-slate-600">
            Please log in to access the Governance Portal.
          </p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-sm font-semibold transition"
          >
            Log In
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
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              County Program Officer &amp; Facility Governance Portal
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {user.assigned_county_name
                ? `Monitoring ${user.assigned_county_name} County`
                : 'Verify facility resource requests before publishing to donors.'}
            </p>
          </div>

          {/* Approval Queue (County Officers & Admins) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Pending Needs Approval Queue ({queue.length})
              </h2>
            </div>

            {queue.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No pending facility requests awaiting review.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {queue.map((need) => (
                  <div
                    key={need.id}
                    className="py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1B7A5E]">
                        {need.facility_name} ({need.county_name}) &bull;{' '}
                        {need.department_name}
                      </p>
                      <h3 className="font-bold text-slate-900 text-sm mt-0.5">
                        {need.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {need.description}
                      </p>
                      <p className="text-xs font-semibold text-slate-800 mt-1 font-mono">
                        Target: KES {Number(need.target_amount).toLocaleString()}
                      </p>
                    </div>

                    {(user.role === 'COUNTY_OFFICER' || user.is_staff) && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(need.id, 'APPROVE')}
                          className="px-3.5 py-2 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(need.id, 'REJECT')}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit a New Resource Need (Facilities / Staff) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#1B7A5E]" /> Submit New Department Resource Need
            </h2>

            <form onSubmit={handleCreateNeed} className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Facility
                  </label>
                  {selectedFacility && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <FacilityOptionAvatar facility={selectedFacility} />
                      <span className="truncate max-w-[160px]">
                        {selectedFacility.county_name}
                      </span>
                    </span>
                  )}
                </div>
                <select
                  required
                  value={selectedFacilityId}
                  onChange={handleFacilityChange}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 outline-none"
                >
                  <option value="">Select Facility</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Clinical Department
                </label>
                <select
                  required
                  value={newNeed.facility_department}
                  onChange={(e) =>
                    setNewNeed({ ...newNeed, facility_department: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 outline-none"
                >
                  <option value="">Select Department</option>
                  {facilityDepts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Need Title
                </label>
                <input
                  type="text"
                  required
                  value={newNeed.title}
                  onChange={(e) => setNewNeed({ ...newNeed, title: e.target.value })}
                  placeholder="e.g., 3 Patient Vital Monitors"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Target Amount (KES)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newNeed.target_amount}
                  onChange={(e) =>
                    setNewNeed({ ...newNeed, target_amount: e.target.value })
                  }
                  placeholder="250000"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Justification &amp; Details
                </label>
                <textarea
                  rows="2"
                  required
                  value={newNeed.description}
                  onChange={(e) =>
                    setNewNeed({ ...newNeed, description: e.target.value })
                  }
                  placeholder="Describe clinical impact and specifications..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit for County Officer Approval'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}