import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/axiosInstance.js';
import { Loader2, Calendar, Users, CreditCard, Tag, AlertTriangle, X, Briefcase } from 'lucide-react';

const STATUS_BADGE = {
  pending:   'badge-warning',
  confirmed: 'badge-success',
  completed: 'badge-success',
  cancelled: 'badge-muted',
  refunded:  'badge-brand',
  failed:    'badge-danger',
};

function CancelDialog({ booking, onConfirm, onClose, isPending }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            <span className="font-semibold">Cancel Booking</span>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-700">
            Are you sure you want to cancel{' '}
            <span className="font-semibold">{booking.packageId?.title ?? booking.itineraryId?.title ?? 'this booking'}</span>?
          </p>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-800 space-y-1.5">
            <p className="font-semibold text-amber-900">Refund Policy</p>
            <p>• More than 7 days before travel: full refund.</p>
            <p>• 3–7 days before travel: 50% refund.</p>
            <p>• Less than 3 days: no refund.</p>
            <p>• Refunds processed within 5–7 business days.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1">
              Keep Booking
            </button>
            <button
              onClick={onConfirm}
              disabled={isPending}
              className="btn-danger flex-1"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Cancel Booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BookingCard({ booking, onCancel }) {
  const badgeCls = STATUS_BADGE[booking.status] ?? 'badge-muted';
  const label = booking.packageId?.title ?? booking.itineraryId?.title ?? '—';
  const destName = booking.destinationId?.name
    ? `${booking.destinationId.name}${booking.destinationId.country ? `, ${booking.destinationId.country}` : ''}`
    : null;
  const formattedStart = booking.travelStartDate
    ? new Date(booking.travelStartDate).toLocaleDateString(undefined, { dateStyle: 'medium' })
    : null;
  const formattedEnd = booking.travelEndDate
    ? new Date(booking.travelEndDate).toLocaleDateString(undefined, { dateStyle: 'medium' })
    : null;
  const formattedDate = formattedStart
    ? (formattedEnd ? `${formattedStart} – ${formattedEnd}` : formattedStart)
    : null;
  const paymentRef =
    booking.paymentId && typeof booking.paymentId === 'object'
      ? (booking.paymentId.providerPaymentId || booking.paymentId.providerOrderId || booking.paymentId._id)
      : booking.paymentId;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <p className="font-bold text-slate-900 truncate">{label}</p>
            <span className={badgeCls + ' capitalize'}>{booking.status}</span>
          </div>

          {destName && <p className="text-xs text-slate-500 mb-3">{destName}</p>}

          <div className="flex flex-wrap gap-4 text-xs text-slate-500">
            {formattedDate && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" /> {formattedDate}
              </span>
            )}
            {booking.numTravelers != null && (
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-400" /> {booking.numTravelers} traveler{booking.numTravelers !== 1 ? 's' : ''}
              </span>
            )}
            {booking.totalAmount != null && (
              <span className="flex items-center gap-1.5 font-semibold text-accent-600">
                <CreditCard className="h-3.5 w-3.5" /> ₹{booking.totalAmount.toLocaleString()}
              </span>
            )}
            {paymentRef && (
              <span className="flex items-center gap-1.5 font-mono text-slate-400">
                <Tag className="h-3.5 w-3.5" /> {paymentRef}
              </span>
            )}
          </div>
        </div>

        {(booking.status === 'pending' || booking.status === 'confirmed') ? (
          <button
            onClick={() => onCancel(booking)}
            className="btn-secondary btn-sm border-rose-200 text-rose-600 hover:bg-rose-50 shrink-0"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function MyBookings() {
  const qc = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn:  () => api.get('/bookings/mine').then((r) => r.data.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.post(`/bookings/${id}/cancel`).then((r) => r.data),
    onSuccess:  () => {
      setActionError('');
      qc.invalidateQueries({ queryKey: ['bookings', 'mine'] });
      setCancelTarget(null);
    },
    onError: (err) => {
      setActionError(err.response?.data?.message || 'Failed to cancel booking.');
      setCancelTarget(null);
    },
  });

  return (
    <div>
      {cancelTarget && (
        <CancelDialog
          booking={cancelTarget}
          onConfirm={() => cancelMutation.mutate(cancelTarget._id)}
          onClose={() => setCancelTarget(null)}
          isPending={cancelMutation.isPending}
        />
      )}

      <h1 className="mb-6 page-heading">My Bookings</h1>

      {actionError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      {isPending ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : isError ? (
        <div className="card border-rose-200 bg-rose-50 p-8 text-center">
          <p className="font-semibold text-rose-700">Could not load bookings</p>
          <p className="mt-1 text-sm text-rose-600">
            {error?.response?.data?.message || 'Please try again in a moment.'}
          </p>
        </div>
      ) : !data?.length ? (
        <div className="empty-state">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
            <Briefcase className="h-7 w-7 text-brand-400" />
          </div>
          <p className="font-semibold text-slate-700">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">Find a destination and book your perfect trip.</p>
          <Link to="/" className="btn-primary mt-5 gap-1.5">
            Browse Destinations
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((b) => (
            <BookingCard key={b._id} booking={b} onCancel={setCancelTarget} />
          ))}
        </div>
      )}
    </div>
  );
}
