export function capitalize(str = '') {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

export function getInitial(name) {
  return (name?.[0] ?? '?').toUpperCase();
}

export function formatCurrency(amount, locale = 'en-IN') {
  const num = Number(amount);
  return Number.isFinite(num) ? `₹${num.toLocaleString(locale)}` : '₹0';
}

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  const fieldMsgs = data?.errors?.map((item) => item.msg).join(' ');
  return fieldMsgs || data?.message || err?.message || fallback;
}

export function getItineraryThumb(itinerary) {
  return itinerary?.image || itinerary?.destinationId?.images?.[0] || '';
}

export function getPlaceLabel(type) {
  if (type === 'hotel') return 'Lodging';
  if (type === 'restaurant') return 'Dining';
  return 'Activity';
}

export function buildProfileFormState(user) {
  return {
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    tripType: user?.preferences?.tripType || '',
    avatarUrl: user?.avatarUrl || '',
  };
}

export function calculateTripCost(days = []) {
  let totalCost = 0;
  let totalActivities = 0;
  for (const day of days) {
    const activities = day?.activities || [];
    totalActivities += activities.length;
    for (const act of activities) {
      const val = parseFloat(act?.cost);
      if (Number.isFinite(val) && val > 0) totalCost += val;
    }
  }
  const avgPerDay = days.length > 0 ? Math.round(totalCost / days.length) : 0;
  return { totalCost, totalActivities, avgPerDay };
}
