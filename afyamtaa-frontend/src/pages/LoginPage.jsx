import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartHandshake,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'COUNTY_OFFICER' || user.role === 'FACILITY' || user.is_staff) {
        navigate('/governance');
      } else {
        navigate('/impact');
      }
    } catch {
      setError('Invalid email address or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300/90 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1B7A5E] focus:ring-2 focus:ring-[#1B7A5E]/15 transition';

  return (
    <div className="max-w-5xl mx-auto py-6 sm:py-10">
      <div className="grid lg:grid-cols-12 gap-7 items-stretch">
        {/* Left: Platform Context & Trust Panel */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-2xl bg-gradient-to-br from-[#145C47] via-[#186B52] to-[#1B7A5E] text-white p-7 shadow-xs">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 text-emerald-50 text-xs font-semibold">
              <HeartHandshake className="w-3.5 h-3.5" /> FundMyFacility Portal
            </div>

            <h2 className="text-2xl font-bold tracking-tight leading-snug">
              Transparent funding for public hospital wards across Kenya.
            </h2>

            <p className="text-xs text-emerald-50/90 leading-relaxed">
              Sign in to access your verified M-Pesa contribution receipts, track equipment
              deliveries, or manage KMFL facility requests.
            </p>

            <ul className="space-y-3 pt-2 text-xs text-emerald-50">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0 mt-0.5" />
                <span>Instant Daraja M-Pesa receipt verification on the public ledger</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0 mt-0.5" />
                <span>Direct ward-level visibility for donors, chamas, NGOs, and sponsors</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0 mt-0.5" />
                <span>Dedicated Governance Portal for Facilities &amp; County Officers</span>
              </li>
            </ul>
          </div>

          <div className="pt-6 border-t border-white/15 flex items-center gap-2.5 text-[11px] text-emerald-100/90">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Every contribution is audited against verified KMFL facilities.</span>
          </div>
        </div>

        {/* Right: Sign-In Card */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs flex flex-col justify-center">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B7A5E]">
              Account Sign In
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Welcome Back
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Enter your credentials to open your Impact Journey or Governance workspace.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <Link
                  to="/transparency"
                  className="text-[11px] font-medium text-slate-400 hover:text-[#1B7A5E] transition"
                >
                  Browse public ledger →
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                'Signing in...'
              ) : (
                <>
                  Sign In to Workspace <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>New to FundMyFacility?</span>
            <Link
              to="/register"
              className="font-bold text-[#1B7A5E] hover:underline"
            >
              Create a Donor, Facility, or Officer account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}