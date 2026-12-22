import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Place from '../models/Place.js';
import Itinerary from '../models/Itinerary.js';
import Favorite from '../models/Favorite.js';
import FavoriteGuide from '../models/FavoriteGuide.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';

const unsplash = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

// ── 1) Destinations (30 verified Unsplash photos) ──────────────────────────
const DESTINATIONS = [
  {
    name: 'Bali',
    country: 'Indonesia',
    description:
      'Tropical island paradise of terraced rice paddies, sacred sea temples, volcanic peaks, and coral reefs. From serene Ubud jungles to cliffside sunsets in Uluwatu, Bali blends spirituality with barefoot luxury.',
    images: [unsplash('1537996194471-e657df975ab4')],
    tags: ['beach', 'nature', 'culture', 'spiritual'],
    bestSeasons: ['April', 'May', 'June', 'September'],
    avgBudgetPerDay: 3500,
    location: { lat: -8.3405, lng: 115.092 },
  },
  {
    name: 'Rajasthan',
    country: 'India',
    description:
      'Land of kings — majestic hilltop forts, mirror-lined palaces, golden Thar desert dunes, and jewel-toned bazaars. Spanning Jaipur, Jodhpur, Jaisalmer, and Udaipur, Rajasthan showcases royal Indian heritage.',
    images: [unsplash('1477587458883-47145ed94245')],
    tags: ['heritage', 'desert', 'culture', 'architecture'],
    bestSeasons: ['October', 'November', 'February', 'March'],
    avgBudgetPerDay: 2400,
    location: { lat: 27.0238, lng: 74.2179 },
  },
  {
    name: 'Santorini',
    country: 'Greece',
    description:
      'Iconic Cycladic island perched atop volcanic cliffs with whitewashed cave villas, cobalt domes, and dramatic Aegean caldera sunsets. Renowned for boutique wineries, black-sand coves, and romance.',
    images: [unsplash('1570077188670-e3a8d69ac5ff')],
    tags: ['beach', 'romantic', 'luxury', 'scenic'],
    bestSeasons: ['May', 'June', 'September', 'October'],
    avgBudgetPerDay: 9000,
    location: { lat: 36.3932, lng: 25.4615 },
  },
  {
    name: 'Paris',
    country: 'France',
    description:
      'The City of Light enchants with Haussmann boulevards, the Eiffel Tower, the Louvre, and storied sidewalk cafés. Paris remains the timeless capital of art, gastronomy, fashion, and romance.',
    images: [unsplash('1502602898657-3e91760cbb34')],
    tags: ['culture', 'romantic', 'art', 'luxury'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 10500,
    location: { lat: 48.8566, lng: 2.3522 },
  },
  {
    name: 'Tokyo',
    country: 'Japan',
    description:
      'A kinetic metropolis where cedar shrines sit beside neon canyons, Michelin-starred ramen counters thrive beside izakayas, and bullet trains run to the second. Tokyo rewards every curious traveler.',
    images: [unsplash('1540959733332-eab4deabeeaf')],
    tags: ['culture', 'food', 'modern', 'urban'],
    bestSeasons: ['March', 'April', 'October', 'November'],
    avgBudgetPerDay: 7500,
    location: { lat: 35.6762, lng: 139.6503 },
  },
  {
    name: 'Dubai',
    country: 'UAE',
    description:
      'A dazzling desert skyline of record-breaking towers, golden dune safaris, luxury beach clubs, and spice-scented historic souks along Dubai Creek. Built for spectacle, comfort, and seamless hospitality.',
    images: [unsplash('1512453979798-5ea266f8880c')],
    tags: ['luxury', 'modern', 'desert', 'shopping'],
    bestSeasons: ['November', 'December', 'February', 'March'],
    avgBudgetPerDay: 12000,
    location: { lat: 25.2048, lng: 55.2708 },
  },
  {
    name: 'Bangkok',
    country: 'Thailand',
    description:
      'Thailand’s electric capital unites gilded royal temples, floating markets, rooftop cocktail bars, and legendary midnight street food. A thrilling contrast of Buddhist serenity and urban momentum.',
    images: [unsplash('1508009603885-50cf7c579365')],
    tags: ['culture', 'food', 'temple', 'nightlife'],
    bestSeasons: ['November', 'December', 'January', 'February'],
    avgBudgetPerDay: 3000,
    location: { lat: 13.7563, lng: 100.5018 },
  },
  {
    name: 'Rome',
    country: 'Italy',
    description:
      'The Eternal City layers millennia of empire, Renaissance frescoes, baroque piazzas, and neighborhood trattorias into one walkable open-air museum from the Colosseum to Trastevere.',
    images: [unsplash('1552832230-c0197dd311b5')],
    tags: ['heritage', 'culture', 'food', 'architecture'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 8500,
    location: { lat: 41.9028, lng: 12.4964 },
  },
  {
    name: 'Maldives',
    country: 'Maldives',
    description:
      'An archipelago of 1,200 coral islands floating in crystalline Indian Ocean lagoons. Overwater villas, manta-ray reefs, and sandbank sunsets define the world’s ultimate barefoot escape.',
    images: [unsplash('1514282401047-d79a71a590e8')],
    tags: ['beach', 'luxury', 'diving', 'romantic'],
    bestSeasons: ['November', 'December', 'March', 'April'],
    avgBudgetPerDay: 20000,
    location: { lat: 3.2028, lng: 73.2207 },
  },
  {
    name: 'Swiss Alps',
    country: 'Switzerland',
    description:
      'Snow-draped granite peaks, turquoise glacial lakes, panoramic mountain railways, and storybook chalets. From Zermatt ski runs to summer meadow hikes in Interlaken, the Alps are breathtaking in every season.',
    images: [unsplash('1506905925346-21bda4d32df4')],
    tags: ['nature', 'adventure', 'skiing', 'scenic'],
    bestSeasons: ['December', 'January', 'July', 'August'],
    avgBudgetPerDay: 18000,
    location: { lat: 46.8182, lng: 8.2275 },
  },
  {
    name: 'New York',
    country: 'USA',
    description:
      'Global capital of theater, skyline views, iconic neighborhoods, and cuisine from every corner of the planet. Walk Central Park at dawn, catch a Broadway matinee, and end with sunset over Brooklyn Bridge.',
    images: [unsplash('1496442226666-8d4d0e62e6e9')],
    tags: ['urban', 'culture', 'food', 'shopping'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 14500,
    location: { lat: 40.7128, lng: -74.006 },
  },
  {
    name: 'Singapore',
    country: 'Singapore',
    description:
      'A futuristic garden city where Supertree groves tower above heritage shophouses and world-famous hawker centers. Safe, spotless, and packed with unforgettable flavors and architecture.',
    images: [unsplash('1525625293386-3f8f99389edd')],
    tags: ['urban', 'food', 'modern', 'culture'],
    bestSeasons: ['February', 'March', 'July', 'August'],
    avgBudgetPerDay: 9500,
    location: { lat: 1.3521, lng: 103.8198 },
  },
  {
    name: 'Kyoto',
    country: 'Japan',
    description:
      'Japan’s cultural heartland of vermilion torii gates, Zen moss gardens, bamboo groves, and wooden teahouses. Experience autumn maples, spring cherry blossoms, and quiet evening walks through Gion.',
    images: [unsplash('1493976040374-85c8e12f0c0e')],
    tags: ['culture', 'heritage', 'temple', 'scenic'],
    bestSeasons: ['March', 'April', 'October', 'November'],
    avgBudgetPerDay: 7200,
    location: { lat: 35.0116, lng: 135.7681 },
  },
  {
    name: 'London',
    country: 'United Kingdom',
    description:
      'Royal palaces, free world-class museums, West End stages, historic pubs, and bustling Borough Market stalls. London fuses centuries of tradition with vibrant contemporary culture.',
    images: [unsplash('1513635269975-59663e0ac1ad')],
    tags: ['heritage', 'urban', 'culture', 'shopping'],
    bestSeasons: ['May', 'June', 'September', 'October'],
    avgBudgetPerDay: 13000,
    location: { lat: 51.5072, lng: -0.1276 },
  },
  {
    name: 'Barcelona',
    country: 'Spain',
    description:
      'Gaudí’s fantastical spires, sunlit Mediterranean beaches, Gothic alleys, and late-night tapas culture. Barcelona bursts with creative energy from sunrise at Barceloneta to dusk at Park Güell.',
    images: [unsplash('1583422409516-2895a77efded')],
    tags: ['architecture', 'beach', 'food', 'nightlife'],
    bestSeasons: ['May', 'June', 'September', 'October'],
    avgBudgetPerDay: 8200,
    location: { lat: 41.3874, lng: 2.1686 },
  },
  {
    name: 'Istanbul',
    country: 'Türkiye',
    description:
      'Where Europe meets Asia across the shimmering Bosphorus. Explore towering Ottoman domes, Byzantine mosaics, labyrinthine spice bazaars, and steaming Turkish hammams.',
    images: [unsplash('1524231757912-21f4fe3a7200')],
    tags: ['heritage', 'culture', 'food', 'architecture'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 4800,
    location: { lat: 41.0082, lng: 28.9784 },
  },
  {
    name: 'Goa',
    country: 'India',
    description:
      'Sun-drenched coastline of palm-fringed beaches, Portuguese pastel churches, cliffside cafés, and swaying backwaters. Goa balances tranquil South Goa retreats with North Goa’s lively spirit.',
    images: [unsplash('1512343879784-a960bf40e7f2')],
    tags: ['beach', 'nightlife', 'food', 'relaxation'],
    bestSeasons: ['November', 'December', 'January', 'February'],
    avgBudgetPerDay: 2800,
    location: { lat: 15.2993, lng: 74.124 },
  },
  {
    name: 'Kerala',
    country: 'India',
    description:
      'God’s Own Country unfolds across emerald Alleppey backwaters, misty Munnar tea estates, Ayurvedic wellness retreats, and spice-rich coastal cuisine along the Arabian Sea.',
    images: [unsplash('1602216056096-3b40cc0c9944')],
    tags: ['nature', 'scenic', 'culture', 'relaxation'],
    bestSeasons: ['September', 'October', 'November', 'December', 'January', 'February'],
    avgBudgetPerDay: 3000,
    location: { lat: 10.8505, lng: 76.2711 },
  },
  {
    name: 'Ladakh',
    country: 'India',
    description:
      'High-altitude Himalayan wonderland of stark desert passes, cobalt Pangong Lake, cliffside Buddhist monasteries, and star-filled night skies built for road-trippers and trekkers.',
    images: [unsplash('1581793745862-99fde7fa73d2')],
    tags: ['adventure', 'nature', 'scenic', 'spiritual'],
    bestSeasons: ['June', 'July', 'August', 'September'],
    avgBudgetPerDay: 3200,
    location: { lat: 34.1526, lng: 77.5771 },
  },
  {
    name: 'Varanasi',
    country: 'India',
    description:
      'One of the world’s oldest continuously inhabited cities, pulsing along the sacred Ganges. Dawn boat rides, ancient sandstone ghats, and luminous evening Ganga Aarti create an unforgettable journey.',
    images: [unsplash('1561361513-2d000a50f0dc')],
    tags: ['spiritual', 'heritage', 'culture', 'food'],
    bestSeasons: ['October', 'November', 'February', 'March'],
    avgBudgetPerDay: 1800,
    location: { lat: 25.3176, lng: 82.9739 },
  },
  {
    name: 'Cape Town',
    country: 'South Africa',
    description:
      'Framed by flat-topped Table Mountain and two colliding oceans, Cape Town delivers wild coastal drives, penguin-dotted beaches, Cape Winelands estates, and vibrant neighborhood markets.',
    images: [unsplash('1580060839134-75a5edca2e99')],
    tags: ['nature', 'adventure', 'scenic', 'beach'],
    bestSeasons: ['November', 'December', 'January', 'February', 'March'],
    avgBudgetPerDay: 5500,
    location: { lat: -33.9249, lng: 18.4241 },
  },
  {
    name: 'Sydney',
    country: 'Australia',
    description:
      'Sparkling harbor city anchored by the Opera House sails, Bondi-to-Coogee ocean walks, ferry rides across blue bays, and a sunlit specialty coffee culture.',
    images: [unsplash('1506973035872-a4ec16b8e8d9')],
    tags: ['beach', 'urban', 'scenic', 'food'],
    bestSeasons: ['October', 'November', 'February', 'March'],
    avgBudgetPerDay: 11000,
    location: { lat: -33.8688, lng: 151.2093 },
  },
  {
    name: 'Machu Picchu',
    country: 'Peru',
    description:
      'Misty 15th-century Inca citadel perched high above the Sacred Valley. Arrive via scenic glass-domed train or multi-day Inca Trail trek for jaw-dropping Andean vistas.',
    images: [unsplash('1526392060635-9d6019884377')],
    tags: ['heritage', 'adventure', 'nature', 'scenic'],
    bestSeasons: ['May', 'June', 'July', 'August', 'September'],
    avgBudgetPerDay: 6500,
    location: { lat: -13.1631, lng: -72.545 },
  },
  {
    name: 'Iceland',
    country: 'Iceland',
    description:
      'Land of fire and ice featuring thundering waterfalls, black basalt beaches, bubbling geothermal lagoons, glacier caves, and dancing Aurora Borealis winters.',
    images: [unsplash('1531366936337-7c912a4589a7')],
    tags: ['nature', 'adventure', 'scenic', 'photography'],
    bestSeasons: ['June', 'July', 'August', 'December', 'January', 'February'],
    avgBudgetPerDay: 16500,
    location: { lat: 64.9631, lng: -19.0208 },
  },
  {
    name: 'Amsterdam',
    country: 'Netherlands',
    description:
      'A picturesque web of tree-lined canals, gable-roofed houses, bicycle paths, Van Gogh galleries, and cozy corner brown cafés.',
    images: [unsplash('1534351590666-13e3e96b5017')],
    tags: ['culture', 'art', 'urban', 'scenic'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 9800,
    location: { lat: 52.3676, lng: 4.9041 },
  },
  {
    name: 'Prague',
    country: 'Czech Republic',
    description:
      'Fairytale spires, cobblestone squares, Gothic bridges over the Vltava, and historic castle courtyards — one of Europe’s best-value cultural treasures.',
    images: [unsplash('1541849546-216549ae216d')],
    tags: ['heritage', 'architecture', 'romantic', 'culture'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 5200,
    location: { lat: 50.0755, lng: 14.4378 },
  },
  {
    name: 'Cappadocia',
    country: 'Türkiye',
    description:
      'Surreal moonscape of honey-colored fairy chimneys, carved cave hotels, underground cities, and hundreds of hot-air balloons drifting across golden dawn skies.',
    images: [unsplash('1641128324972-af3212f0f6bd')],
    tags: ['scenic', 'romantic', 'adventure', 'heritage'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 5800,
    location: { lat: 38.6431, lng: 34.8289 },
  },
  {
    name: 'Amalfi Coast',
    country: 'Italy',
    description:
      'Pastel cliffside villages tumbling into sapphire Tyrrhenian waters, terraced lemon groves, coastal drives, and effortless Mediterranean dining.',
    images: [unsplash('1516483638261-f4dbaf036963')],
    tags: ['romantic', 'beach', 'scenic', 'luxury'],
    bestSeasons: ['May', 'June', 'September', 'October'],
    avgBudgetPerDay: 11500,
    location: { lat: 40.6333, lng: 14.6029 },
  },
  {
    name: 'Queenstown',
    country: 'New Zealand',
    description:
      'Adventure capital of the Southern Hemisphere nestled beside Lake Wakatipu and the Remarkables range — ideal for bungee jumping, Milford Sound cruises, and alpine wine trails.',
    images: [unsplash('1507699622108-4be3abd695ad')],
    tags: ['adventure', 'nature', 'scenic', 'skiing'],
    bestSeasons: ['December', 'January', 'February', 'July', 'August'],
    avgBudgetPerDay: 11800,
    location: { lat: -45.0312, lng: 168.6626 },
  },
  {
    name: 'Phuket',
    country: 'Thailand',
    description:
      'Thailand’s largest island pairs limestone bay cruises to Phi Phi with vibrant Old Town streets, sunset viewpoints, Thai cooking classes, and beachfront resorts.',
    images: [unsplash('1589394815804-964ed0be2eb5')],
    tags: ['beach', 'nature', 'food', 'nightlife'],
    bestSeasons: ['November', 'December', 'January', 'February', 'March'],
    avgBudgetPerDay: 3600,
    location: { lat: 7.8804, lng: 98.3923 },
  },
];

// ── 2) Users (demo account + 11 diverse travelers) ─────────────────────────
const USERS_SEED = [
  { name: 'Demo Traveler',  email: 'demo@traveltrove.com',       phone: '+919800000001', role: 'user',  preferences: { budget: 'moderate', tripType: 'couple', interests: ['culture', 'food', 'scenic', 'beach'] } },
  { name: 'Admin Manager',  email: 'admin@traveltrove.com',      phone: '+919800000099', role: 'admin', preferences: { budget: 'luxury',   tripType: 'solo',   interests: ['adventure', 'heritage', 'culture'] } },
  { name: 'Aarav Sharma',   email: 'aarav@traveltrove.com',      phone: '+919800000002', role: 'user',  preferences: { budget: 'luxury',   tripType: 'family', interests: ['heritage', 'luxury', 'food'] } },
  { name: 'Meera Nair',     email: 'meera@traveltrove.com',      phone: '+919800000003', role: 'user',  preferences: { budget: 'budget',   tripType: 'solo',   interests: ['nature', 'spiritual', 'photography'] } },
  { name: 'Rohan Verma',    email: 'rohan@traveltrove.com',      phone: '+919800000004', role: 'user',  preferences: { budget: 'moderate', tripType: 'friends',interests: ['adventure', 'nightlife', 'beach'] } },
  { name: 'Ananya Gupta',   email: 'ananya@traveltrove.com',     phone: '+919800000005', role: 'user',  preferences: { budget: 'luxury',   tripType: 'couple', interests: ['romantic', 'art', 'architecture'] } },
  { name: 'Kabir Mehta',    email: 'kabir@traveltrove.com',      phone: '+919800000006', role: 'user',  preferences: { budget: 'budget',   tripType: 'solo',   interests: ['hiking', 'adventure', 'scenic'] } },
  { name: 'Priya Iyer',     email: 'priya@traveltrove.com',      phone: '+919800000007', role: 'user',  preferences: { budget: 'moderate', tripType: 'family', interests: ['culture', 'temple', 'food'] } },
  { name: 'Vikram Singh',   email: 'vikram@traveltrove.com',     phone: '+919800000008', role: 'user',  preferences: { budget: 'luxury',   tripType: 'friends',interests: ['modern', 'shopping', 'nightlife'] } },
  { name: 'Sophia Chen',    email: 'sophia@traveltrove.com',     phone: '+919800000009', role: 'user',  preferences: { budget: 'moderate', tripType: 'couple', interests: ['food', 'urban', 'art'] } },
  { name: 'Liam O’Connor',  email: 'liam@traveltrove.com',       phone: '+919800000010', role: 'user',  preferences: { budget: 'moderate', tripType: 'friends',interests: ['adventure', 'skiing', 'nature'] } },
  { name: 'Diya Kulkarni',  email: 'diya@traveltrove.com',       phone: '+919800000011', role: 'user',  preferences: { budget: 'budget',   tripType: 'solo',   interests: ['beach', 'relaxation', 'culture'] } },
  { name: 'Arjun Malhotra', email: 'arjun@traveltrove.com',      phone: '+919800000012', role: 'user',  preferences: { budget: 'luxury',   tripType: 'couple', interests: ['diving', 'luxury', 'romantic'] } },
];

// ── 3) Helpers for rich generated data ─────────────────────────────────────
const HOTEL_PREFIXES = ['Grand', 'The Royal', 'Azure', 'Heritage', 'Serene', 'Summit'];
const HOTEL_SUFFIXES = ['Retreat & Spa', 'Palace Hotel', 'Boutique Suites', 'Resort', 'Collection'];
const REST_PREFIXES  = ['Saffron', 'Harbor', 'Lantern', 'Courtyard', 'Atelier', 'Bistro'];
const REST_SUFFIXES  = ['Kitchen', 'Table', 'Bistro', 'Grill', 'House', 'Eatery'];

const REVIEW_POSITIVE = [
  (n) => `Absolutely fell in love with ${n}! Every morning felt like a postcard and the local food exceeded all expectations.`,
  (n) => `${n} was the highlight of our year. Smooth logistics, warm hospitality, and unforgettable views around every corner.`,
  (n) => `We booked a 5-day trip to ${n} and immediately wished we had stayed a full week. Can’t wait to return!`,
  (n) => `Perfect blend of culture, comfort, and scenery. Easily one of the most photogenic places I have ever visited.`,
  (n) => `Incredible value for the memories made. Sunrise excursions in ${n} alone are worth the entire journey.`,
  (n) => `Traveling here felt effortless. Great stays, friendly locals, and plenty of hidden gems away from the crowds.`,
];

const REVIEW_MIXED = [
  (n) => `${n} is gorgeous and definitely worth seeing once, though peak-season crowds can make popular spots busy after 10 AM.`,
  (n) => `Amazing architecture and food scene in ${n}. Just book tickets in advance and budget a bit extra for transfers.`,
  (n) => `Loved the atmosphere overall, especially at sunset. A couple of touristy restaurants were overpriced, so ask locals for tips.`,
];

const ACTIVITY_TEMPLATES = [
  { time: '08:30 AM', titlePrefix: 'Sunrise walk & breakfast in',    notes: 'Start early for soft light and quieter streets.', mult: 0.12 },
  { time: '10:30 AM', titlePrefix: 'Guided heritage exploration of', notes: 'Pre-booked skip-the-line access recommended.',     mult: 0.25 },
  { time: '01:00 PM', titlePrefix: 'Local tasting lunch at',         notes: 'Try the regional chef’s seasonal specialty.',     mult: 0.18 },
  { time: '03:30 PM', titlePrefix: 'Scenic afternoon outing near',   notes: 'Leave time for photos and a relaxed coffee stop.', mult: 0.20 },
  { time: '07:00 PM', titlePrefix: 'Sunset & evening dining in',     notes: 'Reserve window seating ahead of arrival.',         mult: 0.25 },
];

const CHAT_SNIPPETS = [
  (n) => `Hey everyone! Anyone else landing in ${n} on Friday morning? Happy to split an airport cab.`,
  (n) => `Just booked our sunrise tour in ${n} — heard going before 7 AM beats all the queues!`,
  (n) => `Quick tip for ${n}: carry a light layer for evenings and download offline maps before heading out.`,
  (n) => `Does anyone have a favorite local dinner spot they recommend? Looking for somewhere authentic.`,
  (n) => `We’re planning a relaxed cafe crawl on Day 2 if anyone from the group wants to join!`,
  (n) => `Currency exchange at the downtown kiosk had much better rates than the airport terminal.`,
  (n) => `Just arrived and the weather is unreal right now! Clear blue skies all afternoon.`,
  (n) => `Thank you all for the hotel recs — our room view is insane!`,
  (n) => `Uploading our Day 1 photos tonight. Let’s plan a group sunset meetup tomorrow at 6 PM?`,
  (n) => `Count us in for the sunset meetup! See you all there.`,
];

const pick = (arr, i) => arr[i % arr.length];
const roundTo100 = (n) => Math.max(200, Math.round(n / 100) * 100);

// ── Seed Runner ────────────────────────────────────────────────────────────
const run = async () => {
  await connectDB();

  // Clear all collections for a completely fresh, cohesive mock dataset
  await Promise.all([
    Message.deleteMany({}),
    ChatRoom.deleteMany({}),
    Payment.deleteMany({}),
    Booking.deleteMany({}),
    Review.deleteMany({}),
    Favorite.deleteMany({}),
    FavoriteGuide.deleteMany({}),
    Itinerary.deleteMany({}),
    Place.deleteMany({}),
    Package.deleteMany({}),
    Destination.deleteMany({}),
    User.deleteMany({}),
  ]);
  console.log('Cleared all existing collections.');

  // Ensure text index reflects updated fields (name, country, description, tags)
  try {
    await Destination.collection.dropIndexes();
  } catch { /* no indexes yet */ }
  await Destination.syncIndexes();

  // 1) Users
  const demoHash = await bcrypt.hash('Demo@1234', 10);
  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const users = await User.insertMany(
    USERS_SEED.map((u) => ({
      ...u,
      passwordHash: u.role === 'admin' ? adminHash : demoHash,
      socialOptIn: true,
    }))
  );
  const demoUser = users[0];
  console.log(`Inserted ${users.length} users (user: demo@traveltrove.com / Demo@1234 | admin: admin@traveltrove.com / Admin@1234).`);

  // 2) Destinations (enriched with history, culture, attractions, and activities)
  const enrichedDestinations = DESTINATIONS.map((d) => ({
    ...d,
    history: `${d.name} in ${d.country} carries centuries of layered heritage, shaped by trade routes, local artistry, and storied landmarks that continue to define its historic quarters and living traditions.`,
    culture: `Everyday life in ${d.name} celebrates warm hospitality, seasonal festivals, distinctive regional cuisine, and craft traditions passed down through generations.`,
    attractions: [
      `${d.name} Historic Old Quarter`,
      `${d.name} Panoramic Overlook`,
      `${d.name} Iconic Cultural Landmark`,
      `${d.name} Local Artisan Market`,
    ],
    activities: d.tags.includes('beach')
      ? ['Snorkelling & reef tour', 'Sunset kayaking', 'Coastal cycling', 'Beachfront yoga']
      : d.tags.includes('adventure')
      ? ['Guided mountain trek', 'Sunrise viewpoint hike', 'Local cycling circuit', 'Outdoor photography walk']
      : ['Guided heritage walk', 'Street food tasting tour', 'Local cooking workshop', 'Sunset viewpoint visit'],
  }));
  const destinations = await Destination.insertMany(enrichedDestinations);
  console.log(`Inserted ${destinations.length} destinations.`);

  // 3) Packages (2–3 per destination -> 75 packages)
  const packageDocs = [];
  destinations.forEach((d, idx) => {
    const base = d.avgBudgetPerDay;
    packageDocs.push(
      {
        destinationId: d._id,
        title: `${d.name} Essentials — 4 Days`,
        description: `Curated 4-day getaway covering ${d.name}’s iconic landmarks, neighborhood flavors, and seamless airport transfers.`,
        price: roundTo100(base * 4.5),
        durationDays: 4,
        inclusions: ['4-star central hotel', 'Daily breakfast', 'Airport transfers', 'Guided highlights tour', '24×7 concierge support'],
        images: d.images,
        createdBy: users[idx % users.length]._id,
      },
      {
        destinationId: d._id,
        title: `${d.name} Signature Discovery — 6 Days`,
        description: `Deeper 6-day exploration of ${d.name} featuring private excursions, cultural workshops, and hand-picked dining experiences.`,
        price: roundTo100(base * 7.2),
        durationDays: 6,
        inclusions: ['Boutique 4-star stay', 'Breakfast & 3 curated dinners', 'Private local guide', 'Skip-the-line tickets', 'Day excursion included', 'Airport transfers'],
        images: d.images,
        createdBy: users[(idx + 1) % users.length]._id,
      }
    );
    if (idx % 2 === 0) {
      packageDocs.push({
        destinationId: d._id,
        title: `${d.name} Luxury Escape — 8 Days`,
        description: `Unwind in 5-star comfort with private chauffeur service, spa treatments, sunset cruises, and fine-dining reservations in ${d.name}.`,
        price: roundTo100(base * 13.5),
        durationDays: 8,
        inclusions: ['5-star luxury suite', 'All breakfasts & gourmet dinners', 'Private chauffeur', '2 signature spa sessions', 'Private sunset charter', 'VIP airport fast-track'],
        images: d.images,
        createdBy: users[(idx + 2) % users.length]._id,
      });
    }
  });
  const packages = await Package.insertMany(packageDocs);
  console.log(`Inserted ${packages.length} packages.`);

  // 4) Places (9 per destination: 3 hotels + 3 restaurants + 3 activities -> 270 places)
  const placeDocs = [];
  destinations.forEach((d, idx) => {
    for (let h = 0; h < 3; h++) {
      placeDocs.push({
        destinationId: d._id,
        name: `${pick(HOTEL_PREFIXES, idx + h)} ${d.name} ${pick(HOTEL_SUFFIXES, h + idx)}`,
        type: 'hotel',
        description: `Highly rated stay near ${d.name}’s top neighborhoods with breakfast and tour desk.`,
        priceRange: h === 0 ? '$$$$' : h === 1 ? '$$$' : '$$',
        rating: Number((4.3 + ((idx + h) % 7) * 0.1).toFixed(1)),
        location: {
          lat: d.location.lat + (h - 1) * 0.015,
          lng: d.location.lng + (h - 1) * 0.015,
        },
        images: d.images,
      });
    }
    for (let r = 0; r < 3; r++) {
      placeDocs.push({
        destinationId: d._id,
        name: `${pick(REST_PREFIXES, idx + r)} ${d.name} ${pick(REST_SUFFIXES, r + idx)}`,
        type: 'restaurant',
        description: `Local favorite serving seasonal ${d.country} dishes and traveler staples.`,
        priceRange: r === 0 ? '$$$$' : r === 1 ? '$$$' : '$',
        rating: Number((4.2 + ((idx + r * 2) % 8) * 0.1).toFixed(1)),
        location: {
          lat: d.location.lat + (r - 1) * 0.012,
          lng: d.location.lng - (r - 1) * 0.012,
        },
        images: d.images,
      });
    }
    (d.activities || []).slice(0, 3).forEach((actName, a) => {
      placeDocs.push({
        destinationId: d._id,
        name: actName,
        type: 'activity',
        description: `Guided ${actName.toLowerCase()} experience curated for all skill levels in ${d.name}.`,
        priceRange: a === 0 ? '$$' : a === 1 ? '$$$' : '$',
        rating: Number((4.4 + ((idx + a) % 6) * 0.1).toFixed(1)),
        location: {
          lat: d.location.lat + (a - 1) * 0.01,
          lng: d.location.lng + (a - 1) * 0.01,
        },
        images: d.images,
      });
    });
  });
  const places = await Place.insertMany(placeDocs);
  console.log(`Inserted ${places.length} places (hotels, restaurants, activities).`);

  // 5) Itineraries (2 public per destination = 60, plus 4 owned by demoUser)
  const itineraryDocs = [];
  destinations.forEach((d, idx) => {
    const buildDays = (numDays, budgetFactor) =>
      Array.from({ length: numDays }, (_, dayIdx) => ({
        dayNumber: dayIdx + 1,
        activities: ACTIVITY_TEMPLATES.map((t, actIdx) => ({
          time: t.time,
          title: `${t.titlePrefix} ${d.name} ${dayIdx === 0 ? 'Old Quarter' : dayIdx === 1 ? 'Heartland' : 'Waterfront'}`,
          location: `${d.name}, ${d.country}`,
          notes: t.notes,
          cost: roundTo100(d.avgBudgetPerDay * t.mult * budgetFactor * (0.9 + ((actIdx + dayIdx) % 3) * 0.1)),
        })),
      }));

    itineraryDocs.push(
      {
        ownerId: users[(idx % (users.length - 1)) + 1]._id,
        destinationId: d._id,
        title: `${d.name} Perfect 3-Day First-Timer Guide`,
        image: d.images[0] || '',
        isPublic: true,
        isTemplate: true,
        days: buildDays(3, 1.0),
        favoritesCount: 0,
      },
      {
        ownerId: users[((idx + 3) % (users.length - 1)) + 1]._id,
        destinationId: d._id,
        title: `${d.name} Slow Food & Scenic 4-Day Escape`,
        image: d.images[0] || '',
        isPublic: true,
        isTemplate: idx % 3 === 0,
        days: buildDays(4, 1.25),
        favoritesCount: 0,
      }
    );
  });

  // Add 4 personal itineraries directly owned by demo@traveltrove.com
  for (let i = 0; i < 4; i++) {
    const d = destinations[i];
    itineraryDocs.push({
      ownerId: demoUser._id,
      destinationId: d._id,
      title: `My ${d.name} Dream Trip (${3 + i} Days)`,
      image: d.images[0] || '',
      isPublic: i % 2 === 0,
      isTemplate: false,
      days: Array.from({ length: 3 + i }, (_, dayIdx) => ({
        dayNumber: dayIdx + 1,
        activities: ACTIVITY_TEMPLATES.slice(0, 4).map((t) => ({
          time: t.time,
          title: `${t.titlePrefix} ${d.name}`,
          location: `${d.name}, ${d.country}`,
          notes: t.notes,
          cost: roundTo100(d.avgBudgetPerDay * t.mult),
        })),
      })),
      favoritesCount: 0,
    });
  }
  const itineraries = await Itinerary.insertMany(itineraryDocs);
  console.log(`Inserted ${itineraries.length} itineraries.`);

  // 6) Favorites (~110 favorites, synced back to Itinerary.favoritesCount)
  const favPairs = new Set();
  const favDocs = [];
  const favCountMap = new Map();

  const addFav = (userId, itinId) => {
    const key = `${userId}_${itinId}`;
    if (favPairs.has(key)) return;
    favPairs.add(key);
    favDocs.push({ userId, itineraryId: itinId });
    favCountMap.set(String(itinId), (favCountMap.get(String(itinId)) || 0) + 1);
  };

  // Demo user favorites 8 public itineraries
  itineraries.slice(0, 8).forEach((it) => addFav(demoUser._id, it._id));
  // Community favorites spread across all public itineraries
  itineraries.forEach((it, idx) => {
    if (!it.isPublic) return;
    const count = 2 + (idx % 4);
    for (let k = 0; k < count; k++) {
      const u = users[(idx + k + 1) % users.length];
      addFav(u._id, it._id);
    }
  });
  await Favorite.insertMany(favDocs);
  await Promise.all(
    [...favCountMap.entries()].map(([id, cnt]) =>
      Itinerary.findByIdAndUpdate(id, { $set: { favoritesCount: cnt } })
    )
  );
  // Demo user saves 5 favourite destination guides
  await FavoriteGuide.insertMany(
    destinations.slice(0, 5).map((d) => ({ userId: demoUser._id, destinationId: d._id }))
  );
  console.log(`Inserted ${favDocs.length} itinerary favorites and 5 favourite guides.`);

  // 7) Reviews (6 per destination = 180, 30 package reviews, 20 itinerary reviews)
  const reviewDocs = [];
  destinations.forEach((d, idx) => {
    for (let r = 0; r < 6; r++) {
      const author = users[(idx + r) % users.length];
      const isMixed = r === 4;
      const rating = isMixed ? (r % 2 === 0 ? 3 : 4) : r % 3 === 0 ? 5 : 4;
      const text = isMixed
        ? pick(REVIEW_MIXED, idx + r)(d.name)
        : pick(REVIEW_POSITIVE, idx + r)(d.name);
      const voters = users.slice(0, 1 + ((idx + r) % 4)).map((u) => u._id);
      reviewDocs.push({
        userId: author._id,
        targetType: 'destination',
        targetId: d._id,
        rating,
        text,
        location: d.name,
        activity: pick(d.activities || ['Sightseeing'], r),
        helpfulVotes: voters.length,
        helpfulVoters: voters,
        createdAt: new Date(Date.now() - ((idx * 3 + r * 5) % 120) * 86400000),
      });
    }
  });
  packages.slice(0, 30).forEach((p, idx) => {
    reviewDocs.push({
      userId: users[(idx + 2) % users.length]._id,
      targetType: 'package',
      targetId: p._id,
      rating: idx % 5 === 0 ? 4 : 5,
      text: `Well-paced package with spotless hotels and responsive local guides. Loved every stop on ${p.title}.`,
      location: destinations[idx % destinations.length].name,
      activity: 'Guided Tour',
      helpfulVotes: 2 + (idx % 5),
      helpfulVoters: users.slice(0, 2).map((u) => u._id),
    });
  });
  itineraries.slice(0, 20).forEach((it, idx) => {
    const dest = destinations.find((d) => String(d._id) === String(it.destinationId));
    reviewDocs.push({
      userId: users[(idx + 4) % users.length]._id,
      targetType: 'itinerary',
      targetId: it._id,
      rating: idx % 4 === 0 ? 4 : 5,
      text: `Followed this itinerary almost step for step — ideal pacing, great food picks, and zero wasted time!`,
      location: dest?.name || '',
      activity: pick(dest?.activities || ['Sightseeing'], idx),
      helpfulVotes: 1 + (idx % 4),
      helpfulVoters: users.slice(0, 1).map((u) => u._id),
    });
  });
  const reviews = await Review.insertMany(reviewDocs);
  console.log(`Inserted ${reviews.length} reviews.`);

  // 8) Bookings & Payments (30 bookings including 6 for demoUser)
  const STATUSES = ['confirmed', 'completed', 'pending', 'cancelled', 'refunded'];
  const bookingDocs = [];
  for (let i = 0; i < 30; i++) {
    const pkg = packages[i % packages.length];
    const owner = i < 6 ? demoUser : users[i % users.length];
    const status = i < 6 ? STATUSES[i % STATUSES.length] : STATUSES[(i + 1) % STATUSES.length];
    const travelers = 1 + (i % 4);
    const startOffsetDays = status === 'completed' ? -(30 + i * 3) : 14 + i * 5;
    const start = new Date(Date.now() + startOffsetDays * 86400000);
    const end = new Date(start.getTime() + (pkg.durationDays || 5) * 86400000);

    bookingDocs.push({
      userId: owner._id,
      packageId: pkg._id,
      destinationId: pkg.destinationId,
      travelStartDate: start,
      travelEndDate: end,
      numTravelers: travelers,
      amount: pkg.price * travelers,
      currency: 'INR',
      status,
    });
  }
  const bookings = await Booking.insertMany(bookingDocs);

  const paymentDocs = bookings.map((b, i) => ({
    bookingId: b._id,
    userId: b.userId,
    provider: 'razorpay',
    providerOrderId: `order_mock_${String(100000 + i)}`,
    providerPaymentId: b.status === 'pending' ? undefined : `pay_mock_${String(200000 + i)}`,
    amount: b.amount,
    currency: 'INR',
    status:
      b.status === 'confirmed' || b.status === 'completed'
        ? 'captured'
        : b.status === 'refunded'
        ? 'refunded'
        : b.status === 'cancelled'
        ? 'failed'
        : 'created',
    refundAmount: b.status === 'refunded' ? b.amount : 0,
  }));
  const payments = await Payment.insertMany(paymentDocs);
  await Promise.all(
    payments.map((p) => Booking.findByIdAndUpdate(p.bookingId, { $set: { paymentId: p._id } }))
  );
  console.log(`Inserted ${bookings.length} bookings and ${payments.length} payments.`);

  // 9) ChatRooms (12 rooms: 8 public + 4 private) & Messages (10 per room = 120 messages)
  const roomDocs = destinations.slice(0, 12).map((d, idx) => {
    const isPrivate = idx >= 8;
    const creator = users[idx === 0 ? 0 : (idx + 1) % users.length]._id;
    const memberSet = new Set([creator.toString()]);
    if (idx < 6) memberSet.add(demoUser._id.toString());
    for (let m = 0; m < 4; m++) {
      const candidate = users[(idx + m * 2) % users.length]._id.toString();
      if (!(isPrivate && candidate === demoUser._id.toString())) {
        memberSet.add(candidate);
      }
    }
    const members = [...memberSet].map((id) => new mongoose.Types.ObjectId(id));
    const start = new Date(Date.now() + (15 + idx * 7) * 86400000);
    const end = new Date(start.getTime() + 6 * 86400000);
    return {
      destinationId: d._id,
      name: `${d.name} ${start.toLocaleString('en-US', { month: 'short' })} ${isPrivate ? 'Private Crew' : 'Crew'}`,
      description: isPrivate
        ? `Invite-only travel planning group for ${d.name}.`
        : `Open travel group for anyone heading to ${d.name} — share plans, tips, and meetups!`,
      isPrivate,
      createdBy: creator,
      invitedUsers: members,
      members,
      dateRangeStart: start,
      dateRangeEnd: end,
    };
  });
  const rooms = await ChatRoom.insertMany(roomDocs);

  const messageDocs = [];
  rooms.forEach((room, rIdx) => {
    const destName = destinations[rIdx].name;
    CHAT_SNIPPETS.forEach((fn, mIdx) => {
      messageDocs.push({
        roomId: room._id,
        senderId: room.members[mIdx % room.members.length],
        text: fn(destName),
        createdAt: new Date(Date.now() - (CHAT_SNIPPETS.length - mIdx) * 3600000 - rIdx * 600000),
      });
    });
  });
  const messages = await Message.insertMany(messageDocs);
  console.log(`Inserted ${rooms.length} chat rooms and ${messages.length} messages.`);

  console.log('\n=== Mock Data Summary ===');
  console.log(`Users        : ${users.length}`);
  console.log(`Destinations : ${destinations.length}`);
  console.log(`Packages     : ${packages.length}`);
  console.log(`Places       : ${places.length}`);
  console.log(`Itineraries  : ${itineraries.length}`);
  console.log(`Favorites    : ${favDocs.length}`);
  console.log(`Reviews      : ${reviews.length}`);
  console.log(`Bookings     : ${bookings.length}`);
  console.log(`Payments     : ${payments.length}`);
  console.log(`ChatRooms    : ${rooms.length}`);
  console.log(`Messages     : ${messages.length}`);
  console.log('Total docs   :',
    users.length + destinations.length + packages.length + places.length +
    itineraries.length + favDocs.length + reviews.length + bookings.length +
    payments.length + rooms.length + messages.length
  );

  await mongoose.disconnect();
  console.log('Done.');
};

run().catch((err) => {
  console.error('Seed mock data failed:', err);
  process.exit(1);
});
