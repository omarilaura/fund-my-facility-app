import { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  PackageCheck,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const PRESET_AMOUNTS = [100, 1000, 5000, 10000];

export default function SupportDrawer({ facility, department, onClose, onSuccess }) {
  const { user } = useAuth();
  const [mode, setMode] = useState('CASH');
  const [selectedNeedId, setSelectedNeedId] = useState(
    department.needs?.[0]?.id || ''
  );

  const [amount, setAmount] = useState(1000);
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [donorName, setDonorName] = useState(
    user?.organization_name || user?.full_name || ''
  );
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [equipmentDesc, setEquipmentDesc] = useState('');
  const [equipmentQty, setEquipmentQty] = useState(1);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [contributionId, setContributionId] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [receiptNumber, setReceiptNumber] = useState('');

  // Reset form state whenever the user switches to a different department card
  useEffect(() => {
    setSelectedNeedId(department.needs?.[0]?.id || '');
    setError('');
    setFailureReason('');
    setContributionId(null);
    setPaymentStatus(null);
    setReceiptNumber('');
  }, [department]);

  useEffect(() => {
    if (!contributionId || paymentStatus !== 'PENDING_PAYMENT') return;

    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/payments/status/${contributionId}/`);
        if (res.data.status === 'PAID') {
          setPaymentStatus('PAID');
          setReceiptNumber(res.data.mpesa_receipt_number || 'CONFIRMED');
          clearInterval(interval);
          if (onSuccess) onSuccess();
        } else if (res.data.status === 'FAILED') {
          setFailureReason(
            res.data.result_desc || 'Payment was cancelled or timed out.'
          );
          setPaymentStatus('FAILED');
          clearInterval(interval);
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [contributionId, paymentStatus, onSuccess]);

  const handleCashSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFailureReason('');
    setSubmitting(true);

    try {
      const res = await api.post('/payments/mpesa/stk-push/', {
        facility_id: facility.id,
        facility_department_id: department.id,
        resource_need_id: selectedNeedId || null,
        amount_kes: Number(amount),
        phone_number: phone.trim(),
        donor_display_name: donorName,
        is_anonymous: isAnonymous,
      });
      setContributionId(res.data.contribution_id);
      setPaymentStatus('PENDING_PAYMENT');
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not initiate M-Pesa STK Push.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEquipmentSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.post('/contributions/pledges/', {
        facility: facility.id,
        facility_department: department.id,
        resource_need: selectedNeedId || null,
        donor_display_name: donorName || 'Community Donor',
        is_anonymous: isAnonymous,
        equipment_description: equipmentDesc,
        equipment_quantity: Number(equipmentQty),
        phone_number: phone.trim(),
      });
      setPaymentStatus('PLEDGED');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Could not record equipment pledge.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      aria-label={`Support ${department.department_name}`}
      className="w-full lg:w-[390px] xl:w-[420px] shrink-0 lg:sticky lg:top-20 bg-white rounded-2xl border border-slate-200/90 shadow-lg overflow-hidden transition-all duration-300"
    >
      {/* Header */}
      <div className="px-5 py-4 bg-[#EBF5F1] border-b border-emerald-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-wider text-[#1B7A5E] uppercase">
            Verified via Daraja API
          </p>
          <h3 className="font-bold text-slate-900 text-base leading-snug mt-0.5 truncate">
            Support {department.department_name}
          </h3>
          <p className="text-xs text-slate-600 truncate">{facility.name}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close support drawer"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-white/80 hover:text-slate-800 transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-5 max-h-[calc(100vh-11rem)] overflow-y-auto">
        {paymentStatus === 'PENDING_PAYMENT' ? (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-[#1B7A5E] animate-spin mx-auto" />
            <h4 className="font-bold text-slate-900 text-base">
              Check your phone for M-Pesa PIN
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              We sent an STK Push prompt of{' '}
              <strong>KES {Number(amount).toLocaleString()}</strong> to{' '}
              <strong>{phone}</strong>. Enter your M-Pesa PIN to complete.
            </p>
          </div>
        ) : paymentStatus === 'PAID' ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-[#1B7A5E] mx-auto" />
            <h4 className="font-bold text-slate-900 text-base">
              Asante! Contribution Confirmed
            </h4>
            <p className="text-xs text-slate-600">
              M-Pesa Receipt:{' '}
              <span className="font-mono font-bold text-slate-900">
                {receiptNumber}
              </span>
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : paymentStatus === 'FAILED' ? (
          <div className="py-8 text-center space-y-3">
            <AlertCircle className="w-11 h-11 text-red-500 mx-auto" />
            <h4 className="font-bold text-slate-900 text-base">
              M-Pesa Payment Not Completed
            </h4>
            <p className="text-xs text-slate-600">{failureReason}</p>
            <button
              type="button"
              onClick={() => setPaymentStatus(null)}
              className="mt-2 px-5 py-2 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : paymentStatus === 'PLEDGED' ? (
          <div className="py-8 text-center space-y-3">
            <PackageCheck className="w-11 h-11 text-[#1B7A5E] mx-auto" />
            <h4 className="font-bold text-slate-900 text-base">
              Equipment Pledge Recorded
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your pledge has been logged on the Public Transparency Ledger for
              County Officer coordination.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => setMode('CASH')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === 'CASH'
                    ? 'bg-white text-[#1B7A5E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> M-Pesa Cash
              </button>
              <button
                type="button"
                onClick={() => setMode('EQUIPMENT')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === 'EQUIPMENT'
                    ? 'bg-white text-[#1B7A5E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5" /> Equipment
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {department.needs && department.needs.length > 0 && (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Specific Verified Need (Optional)
                </label>
                <select
                  value={selectedNeedId}
                  onChange={(e) => setSelectedNeedId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white text-slate-800 outline-none focus:border-[#1B7A5E]"
                >
                  <option value="">
                    General {department.department_name} Support
                  </option>
                  {department.needs.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title} (Target: KES{' '}
                      {Number(n.target_amount).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'CASH' ? (
              <form onSubmit={handleCashSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Select or Enter Amount (KES)
                  </label>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(preset)}
                        className={`py-2 rounded-xl border text-xs font-bold font-mono transition cursor-pointer ${
                          Number(amount) === preset
                            ? 'border-[#1B7A5E] bg-[#EBF5F1] text-[#145C47]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        KES {preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono outline-none focus:border-[#1B7A5E]"
                    placeholder="Custom KES amount"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    M-Pesa Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="254708374149 or 0712 345 678"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                  />
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="Your Name / Chama / Company"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="rounded text-[#1B7A5E]"
                    />
                    Post anonymously on public ledger
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white font-semibold text-xs transition cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Sending STK Push...'
                    : `Pay KES ${Number(amount || 0).toLocaleString()} with M-Pesa`}
                </button>
              </form>
            ) : (
              <form onSubmit={handleEquipmentSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Equipment Description
                  </label>
                  <input
                    type="text"
                    required
                    value={equipmentDesc}
                    onChange={(e) => setEquipmentDesc(e.target.value)}
                    placeholder="e.g., 2 Hydraulic Delivery Beds"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={equipmentQty}
                      onChange={(e) => setEquipmentQty(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712 345 678"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="Donor / Organization Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#1B7A5E]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#1B7A5E] hover:bg-[#145C47] text-white font-semibold text-xs transition cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting Pledge...'
                    : 'Submit Equipment Pledge'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </aside>
  );
}