export const HERO_SLIDES = [
  { title: 'Bali, Indonesia', url: '/assets/images/photo-1537996194471-e657df975ab4.jpg' },
  { title: 'Santorini, Greece', url: '/assets/images/photo-1570077188670-e3a8d69ac5ff.jpg' },
  { title: 'Swiss Alps, Switzerland', url: '/assets/images/photo-1506905925346-21bda4d32df4.jpg' },
  { title: 'Tokyo, Japan', url: '/assets/images/photo-1540959733332-eab4deabeeaf.jpg' },
  { title: 'Maldives', url: '/assets/images/photo-1514282401047-d79a71a590e8.jpg' },
  { title: 'Machu Picchu, Peru', url: '/assets/images/photo-1526392060635-9d6019884377.jpg' },
  { title: 'Iceland', url: '/assets/images/photo-1531366936337-7c912a4589a7.jpg' },
];

export const POPULAR_SEARCHES = ['Japan', 'Beach', 'Adventure', 'Heritage', 'Romantic'];

export const DESTINATION_TABS = ['Overview', 'Itineraries', 'Places', 'Reviews'];

export const MY_ITINERARY_TABS = ['Mine', 'Followed', 'Cloned', 'Favourites', 'Favourite Guides'];

export const ADMIN_TABS = [
  'Overview',
  'Users',
  'Guides & Destinations',
  'Activities & Places',
  'Itineraries',
  'Reviews & Ratings',
];

export const TRIP_TYPE_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'solo', label: 'Solo' },
  { value: 'couple', label: 'Couple' },
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
];

export const GUIDE_REVIEW_ELIGIBILITY_BADGE = {
  admin: 'Admin access',
  itinerary_owner: 'Unlocked — you created an itinerary for this guide',
  itinerary_cloned: 'Unlocked — you cloned an itinerary for this guide',
  group_member: 'Unlocked — member of a travel group for this destination',
  itinerary_follower: 'Unlocked — you follow an itinerary for this destination',
};

export const EMPTY_GUIDE_FORM = {
  name: '', country: '', description: '', history: '', culture: '',
  attractions: '', activities: '', tags: '', bestSeasons: '', avgBudgetPerDay: '', image: '',
};

export const emptyActivity = () => ({ time: '', title: '', location: '', notes: '', cost: '' });

export const emptyDay = (num) => ({
  dayNumber: num,
  activities: [emptyActivity()],
});

export const AVATAR_OPTIONS = Array.from({ length: 50 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return { id: idx + 1, url: `/assets/avatars/avatar-${num}.svg`, label: `Avatar ${idx + 1}` };
});
