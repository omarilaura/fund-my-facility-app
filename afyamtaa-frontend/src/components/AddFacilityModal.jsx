import { useState, useEffect, useMemo } from 'react';
import { X, Hospital, Plus, AlertCircle, CheckCircle2, Building2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const FACILITY_TYPES = [
  { value: 'NATIONAL_REFERRAL', label: 'National Referral Hospital (Level 6)' },
  { value: 'COUNTY_REFERRAL', label: 'County Referral Hospital (Level 5)' },
  { value: 'SUB_COUNTY_HOSPITAL', label: 'Sub-County Hospital (Level 4)' },
  { value: 'HEALTH_CENTER', label: 'Health Centre (Level 3)' },
  { value: 'DISPENSARY', label: 'Dispensary (Level 2)' },
];

export default function AddFacilityModal({ isOpen, onClose, counties = [], onCreated }) {
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    kmfl_code: '',
    facility_type: 'SUB_COUNTY_HOSPITAL',
    county: '',
    sub_county: '',
    readiness_score: '65',
    image_url: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imgPreviewError, setImgPreviewError] = useState(false);

  useEffect(() => {
    if (isOpen && counties.length > 0 && !formData.county) {
      const defaultCounty =
        counties.find((c) => c.sub_counties && c.sub_counties.length > 0) || counties[0];
      setFormData((prev) => ({
        ...prev,
        county: String(defaultCounty.id),
        sub_county: defaultCounty.sub_counties?.[0]
          ? String(defaultCounty.sub_counties[0].id)
          : '',
      }));
    }
  }, [isOpen, counties, formData.county]);

  useEffect(() => {
    if (!isOpen) {
      setError('');
      setImgPreviewError(false);
    }
  }, [isOpen]);

  const selectedCountyObj = useMemo(
    () => counties.find((c) => String(c.id) === String(formData.county)),
    [counties, formData.county]
  );

  const availableSubCounties = selectedCountyObj?.sub_counties || [];

  if (!user?.is_superuser || !isOpen) {
    return null;
  }

  const handleCountyChange = (e) => {
    const nextCountyId = e.target.value;
    const nextCounty = counties.find((c) => String(c.id) === String(nextCountyId));
    const firstSubId = nextCounty?.sub_counties?.[0]?.id
      ? String(nextCounty.sub_counties[0].id)
      : '';

    setFormData((prev) => ({
      ...prev,
      county: nextCountyId,
      sub_county: firstSubId,
    }));
  };

  const handleImageUrlChange = (e) => {
    setImgPreviewError(false);
    setFormData((prev) => ({ ...prev, image_url: e.target.value }));
  };

  const trimmedImageUrl = formData.image_url.trim();
  const isHttpUrl = /^https?:\/\//i.test(trimmedImageUrl);
  const showPreview = Boolean(trimmedImageUrl) && isHttpUrl && !imgPreviewError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.county || !formData.sub_county) {
      setError('Please select both a county and a sub-county.');
      return;
    }

    if (trimmedImageUrl && !isHttpUrl) {
      setError('Profile image URL must start with http:// or https://.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        kmfl_code: formData.kmfl_code.trim().toUpperCase(),
        facility_type: formData.facility_type,
        county: Number(formData.county),
        sub_county: Number(formData.sub_county),
        readiness_score: Math.min(
          100,
          Math.max(0, Number(formData.readiness_score) || 50)
        ),
        image_url: trimmedImageUrl,
        description: formData.description.trim(),
      };

      const res = await api.post('/facilities/', payload);
      setFormData({
        name: '',
        kmfl_code: '',
        facility_type: 'SUB_COUNTY_HOSPITAL',
        county: formData.county,
        sub_county: formData.sub_county,
        readiness_score: '65',
        image_url: '',
        description: '',
      });
      setImgPreviewError(false);
      onCreated?.(res.data);
      onClose?.();
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const firstValue = Object.values(data).flat()[0];
        setError(String(firstValue));
      } else {
        setError('Could not create facility. Ensure you are signed in as a superuser.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 transition';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-facility-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl my-8 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#145C47] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Hospital className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Superuser Admin Action
              </span>
              <h2 id="add-facility-title" className="text-base font-bold leading-tight">
                Add Healthcare Facility
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-emerald-100 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-[#EBF5F1] border border-[#1B7A5E]/20 text-xs text-[#145C47] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1B7A5E]" />
            <span>
              All 14 clinical departments are automatically activated for every newly added facility.
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Facility Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Mvita Sub-County Hospital"
                className={fieldClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                KMFL Code
              </label>
              <input
                type="text"
                required
                value={formData.kmfl_code}
                onChange={(e) => setFormData({ ...formData, kmfl_code: e.target.value })}
                placeholder="e.g., KMFL-001-MVITA-02"
                className={`${fieldClass} font-mono uppercase`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Facility Level / Type
              </label>
              <select
                value={formData.facility_type}
                onChange={(e) => setFormData({ ...formData, facility_type: e.target.value })}
                className={fieldClass}
              >
                {FACILITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                County
              </label>
              <select
                required
                value={formData.county}
                onChange={handleCountyChange}
                className={fieldClass}
              >
                <option value="">Select County</option>
                {counties.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sub-County
              </label>
              <select
                required
                value={formData.sub_county}
                onChange={(e) => setFormData({ ...formData, sub_county: e.target.value })}
                disabled={availableSubCounties.length === 0}
                className={`${fieldClass} disabled:bg-slate-100 disabled:text-slate-400`}
              >
                {availableSubCounties.length === 0 ? (
                  <option value="">No sub-counties seeded for county</option>
                ) : (
                  availableSubCounties.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Readiness Score (0–100%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={formData.readiness_score}
                onChange={(e) =>
                  setFormData({ ...formData, readiness_score: e.target.value })
                }
                className={`${fieldClass} font-mono`}
              />
            </div>

            {/* Profile Image URL + Preview */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Profile Image URL
              </label>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl border border-slate-200 bg-[#EBF5F1] overflow-hidden shrink-0 flex items-center justify-center">
                  {showPreview ? (
                    <img
                      src={trimmedImageUrl}
                      alt="Facility profile preview"
                      onError={() => setImgPreviewError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Building2 className="w-6 h-6 text-[#1B7A5E]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={handleImageUrlChange}
                    placeholder="https://example.com/hospital-profile.jpg"
                    className={fieldClass}
                  />
                  {trimmedImageUrl && !isHttpUrl && (
                    <p className="text-[11px] text-amber-700 mt-1">
                      Enter a valid http:// or https:// image URL.
                    </p>
                  )}
                  {imgPreviewError && isHttpUrl && (
                    <p className="text-[11px] text-amber-700 mt-1">
                      Could not load image preview from that URL.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Facility Summary
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Brief overview of wards served and community health priorities..."
                className={fieldClass}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || availableSubCounties.length === 0}
              className="px-5 py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Saving Facility...' : 'Save Facility'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
