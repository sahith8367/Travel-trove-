import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { X, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/axiosInstance.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { todayISO } from '../../utils/date.js';

export default function BookingModal({ pkg, destinationId, onClose }) {
  const { user } = useAuth();
  const [step, setStep] = useState('form');
  const [errMsg, setErrMsg] = useState('');
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { numTravelers: 1 },
  });

  const numTravelers = Number(watch('numTravelers') || 1);
  const total = pkg.price * numTravelers;

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });

  const onSubmit = async ({ travelStartDate, travelEndDate, numTravelers: count }) => {
    setErrMsg('');
    if (travelStartDate < todayISO()) {
      setErrMsg('Trip start date cannot be before today.');
      setStep('error');
      return;
    }
    if (travelEndDate < travelStartDate) {
      setErrMsg('Trip end date cannot be before the start date.');
      setStep('error');
      return;
    }

    setStep('processing');
    try {
      const { data: bData } = await api.post('/bookings', {
        packageId: pkg._id,
        destinationId,
        travelStartDate,
        travelEndDate,
        numTravelers: Number(count),
      });
      const booking = bData.data;

      const { data: oData } = await api.post(`/bookings/${booking._id}/create-payment`);
      const orderInfo = oData.data;

      const ok = await loadRazorpay();
      if (!ok) throw new Error('Failed to load Razorpay SDK.');

      const rzp = new window.Razorpay({
        key: orderInfo.keyId,
        amount: orderInfo.amountInPaise,
        currency: orderInfo.currency,
        name: 'Traveltrove',
        description: pkg.title,
        order_id: orderInfo.orderId,
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#1b6d82' },
        handler: () => setStep('done'),
        modal: { ondismiss: () => setStep('form') },
      });
      rzp.open();
    } catch (err) {
      setErrMsg(err.response?.data?.message || err.message || 'Booking failed.');
      setStep('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">Book — {pkg.title}</h2>
          <button onClick={onClose} aria-label="Close modal" className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5">
          {step === 'form' && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-xs">Start Date</label>
                  <input
                    type="date"
                    min={todayISO()}
                    className="input-sm"
                    {...register('travelStartDate', { required: 'Required' })}
                  />
                  {errors.travelStartDate && <p className="field-error">{errors.travelStartDate.message}</p>}
                </div>
                <div>
                  <label className="label-xs">End Date</label>
                  <input
                    type="date"
                    min={watch('travelStartDate') || todayISO()}
                    className="input-sm"
                    {...register('travelEndDate', { required: 'Required' })}
                  />
                  {errors.travelEndDate && <p className="field-error">{errors.travelEndDate.message}</p>}
                </div>
              </div>
              <div>
                <label className="label-xs">Travellers</label>
                <input type="number" min="1" max="20" className="input-sm" {...register('numTravelers', { required: true, min: 1 })} />
              </div>
              <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">
                    ₹{pkg.price.toLocaleString()} × {numTravelers} traveller{numTravelers > 1 ? 's' : ''}
                  </span>
                  <span className="font-bold text-accent-600 text-base">₹{total.toLocaleString()}</span>
                </div>
              </div>
              <button type="submit" className="btn-primary w-full">Proceed to Payment</button>
            </form>
          )}

          {step === 'processing' && (
            <div className="flex flex-col items-center py-10 gap-3 text-slate-600">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <p className="text-sm">Creating your booking…</p>
            </div>
          )}

          {step === 'done' && (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
              </div>
              <p className="font-bold text-slate-900">Payment submitted!</p>
              <p className="mt-1 text-sm text-slate-500">
                Confirmation happens via webhook — check{' '}
                <Link to="/bookings" className="text-brand-600 hover:underline font-medium" onClick={onClose}>
                  My Bookings
                </Link>{' '}
                shortly.
              </p>
              <button onClick={onClose} className="btn-secondary mt-4 btn-sm">Close</button>
            </div>
          )}

          {step === 'error' && (
            <div className="py-6 text-center">
              <p className="font-semibold text-rose-600 mb-1">Something went wrong</p>
              <p className="text-sm text-slate-500 mb-4">{errMsg}</p>
              <button onClick={() => setStep('form')} className="btn-secondary btn-sm">Try again</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
