import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Users,
  Globe,
  Building2,
  Hospital,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Hash,
  MapPin,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  {
    key: 'INDIVIDUAL',
    title: 'Individual Donor',
    subtitle: 'Give directly as a citizen or well-wisher',
    badge: 'Donor',
    icon: User,
  },
  {
    key: 'COMMUNITY_GROUP',
    title: 'Community Group',
    subtitle: 'Chama, church, or alumni welfare pool',
    badge: 'Group',
    icon: Users,
  },
  {
    key: 'NGO',
    title: 'NGO & Foundation',
    subtitle: 'Grants & structured health partnerships',
    badge: 'Partner',
    icon: Globe,
  },
  {
    key: 'CORPORATE',
    title: 'Corporate Sponsor',
    subtitle: 'CSR initiatives & hospital ward adoption',
    badge: 'Sponsor',
    icon: Building2,
  },
  {
    key: 'FACILITY',
    title: 'Healthcare Facility',
    subtitle: 'Publish verified ward equipment needs',
    badge: 'Verified',
    icon: Hospital,
  },
  {
    key: 'COUNTY_OFFICER',
    title: 'County Program Officer',
    subtitle: 'Audit, approve & oversee county needs',
    badge: 'Oversight',
    icon: ShieldCheck,
  },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [counties, setCounties] = useState([]);
  const [selectedRole, setSelectedRole] = useState('INDIVIDUAL');
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    password: '',
    organization_name: '',
    registration_number: '',
    assigned_county: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/facilities/counties/')
      .then((res) => {
        setCounties(res.data.results || res.data);
      })
      .catch(() => {});
  }, []);

  const needsOrgName = ['COMMUNITY_GROUP', 'NGO', 'CORPORATE', 'FACILITY'].includes(selectedRole);
  const needsRegNumber = ['NGO', 'CORPORATE', 'FACILITY'].includes(selectedRole);
  const needsCounty = selectedRole === 'COUNTY_OFFICER';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        role: selectedRole,
        assigned_county:
          needsCounty && formData.assigned_county ? Number(formData.assigned_county) : null,
      };
      await api.post('/auth/register/', payload);
      const user = await login(formData.email, formData.password);

      if (user.role === 'COUNTY_OFFICER' || user.role === 'FACILITY') {
        navigate('/governance');
      } else {
        navigate('/impact');
      }
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const firstMsg = Object.values(data).flat()[0];
        setError(String(firstMsg));
      } else {
        setError('Registration failed. Please verify your details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeRoleObj = ROLES.find((r) => r.key === selectedRole);
  const ActiveIcon = activeRoleObj?.icon || User;

  const inputClass =
    'w-full rounded-xl border border-slate-300/90 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 transition';

  return (
    <div className="max-w-7xl mx-auto py-4 sm:py-6">
      {/* Page Header */}
      <div className="mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-xl font-bold tracking-tight text-slate-900">
            Create Your FundMyFacility Account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Select your role below to customize your workspace, receipts, and governance access.
          </p>
        </div>

        <p className="text-xs text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="text-[#1B7A5E] font-bold hover:underline">
            Sign in here →
          </Link>
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-7 items-start">
        {/* Left: Role Selector (Dropdown on Mobile, Grid on Desktop/Tablet) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3.5 sm:mb-4">
              <label
                htmlFor="mobile-role-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-400"
              >
                Step 1 — Select Account Role
              </label>
              <span className="hidden sm:inline text-xs font-semibold text-[#1B7A5E]">
                Selected: {activeRoleObj?.title}
              </span>
            </div>

            {/* Mobile Dropdown (< 640px) */}
            <div className="sm:hidden space-y-2.5">
              <div className="relative">
                <div className="w-8 h-8 rounded-lg bg-[#1B7A5E] text-white flex items-center justify-center absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ActiveIcon className="w-4 h-4" />
                </div>
                <select
                  id="mobile-role-select"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#1B7A5E]/40 bg-[#EBF5F1]/60 pl-13 pr-10 py-3 text-sm font-bold text-slate-900 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/20 transition"
                >
                  {ROLES.map((role) => (
                    <option key={role.key} value={role.key}>
                      {role.title} ({role.badge})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#145C47] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <p className="text-xs text-slate-500 px-1">
                {activeRoleObj?.subtitle}
              </p>
            </div>

            {/* Tablet & Desktop Card Grid (>= 640px) */}
            <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {ROLES.map((role) => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    onClick={() => setSelectedRole(role.key)}
                    className={[
                      'group relative text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[142px]',
                      isSelected
                        ? 'border-[#1B7A5E] bg-[#EBF5F1]/80 shadow-[inset_0_0_0_1px_rgba(27,122,94,0.2)]'
                        : 'border-slate-200/90 bg-white hover:border-[#1B7A5E]/50 hover:bg-slate-50/70',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div
                        className={[
                          'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
                          isSelected
                            ? 'bg-[#1B7A5E] text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600 group-hover:bg-white group-hover:text-[#1B7A5E]',
                        ].join(' ')}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1B7A5E]" />
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-500">
                          {role.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="font-bold text-slate-900 text-sm leading-snug">{role.title}</p>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{role.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Public Accountability Card (Hidden on small mobile to keep form immediately visible) */}
          <div className="hidden sm:flex bg-white rounded-2xl border border-slate-200/90 p-5 items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF5F1] text-[#1B7A5E] flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                100% Public Ledger &amp; KMFL Verification
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Every M-Pesa contribution generates a verifiable Daraja receipt on the Transparency
                Ledger. Healthcare facilities and County Officers undergo KMFL and administrative
                verification before publishing ward funding requests.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Dynamic Registration Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="pb-4 mb-5 border-b border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#145C47] text-white flex items-center justify-center shrink-0">
              <ActiveIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B7A5E]">
                Step 2 — Account Details
              </p>
              <h2 className="text-base font-bold text-slate-900">
                Register as {activeRoleObj?.title}
              </h2>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {selectedRole === 'FACILITY' || selectedRole === 'COUNTY_OFFICER'
                  ? 'Contact Person Full Name'
                  : 'Full Name'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="e.g., Wanjiru Kamau"
                  className={inputClass}
                />
              </div>
            </div>

            {needsOrgName && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {selectedRole === 'FACILITY'
                    ? 'Healthcare Facility Name'
                    : 'Group / Organization Name'}
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formData.organization_name}
                    onChange={(e) =>
                      setFormData({ ...formData, organization_name: e.target.value })
                    }
                    placeholder={
                      selectedRole === 'FACILITY'
                        ? 'e.g., Likoni Sub-County Hospital'
                        : 'e.g., Umoja Welfare Chama'
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {needsRegNumber && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {selectedRole === 'FACILITY' ? 'KMFL Code' : 'Registration / Permit Number'}
                </label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formData.registration_number}
                    onChange={(e) =>
                      setFormData({ ...formData, registration_number: e.target.value })
                    }
                    placeholder={
                      selectedRole === 'FACILITY' ? 'e.g., KMFL-001-01' : 'e.g., REG/2026/8841'
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            {needsCounty && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Assigned County
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    required
                    value={formData.assigned_county}
                    onChange={(e) => setFormData({ ...formData, assigned_county: e.target.value })}
                    className={`${inputClass} appearance-none`}
                  >
                    <option value="">Select County</option>
                    {counties.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                M-Pesa Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={formData.phone_number}
                  onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                  placeholder="0712 345 678"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                'Creating Account...'
              ) : (
                <>
                  Create {activeRoleObj?.title} Account <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-center text-slate-500 mt-5 pt-4 border-t border-slate-100">
            Already have an account?{' '}
            <Link to="/login" className="text-[#1B7A5E] font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}