import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Destination from '../models/Destination.js';
import Place from '../models/Place.js';

// Maps keywords to local downloaded assets stored in frontend/public/assets/images/.
const LOCAL_MAP = {
  bali: 'photo-1537996194471-e657df975ab4.jpg',
  rajasthan: 'photo-1477587458883-47145ed94245.jpg',
  jaipur: 'photo-1599661046289-e31897846e41.jpg',
  udaipur: 'photo-1524492412937-b28074a5d7da.jpg',
  santorini: 'photo-1570077188670-e3a8d69ac5ff.jpg',
  paris: 'photo-1502602898657-3e91760cbb34.jpg',
  tokyo: 'photo-1540959733332-eab4deabeeaf.jpg',
  kyoto: 'photo-1493976040374-85c8e12f0c0e.jpg',
  osaka: 'photo-1528164344705-47542687000d.jpg',
  dubai: 'photo-1512453979798-5ea266f8880c.jpg',
  bangkok: 'photo-1508009603885-50cf7c579365.jpg',
  thailand: 'photo-1563492065599-3520f775eeed.jpg',
  kohsamui: 'photo-1589394815804-964ed0be2eb5.jpg',
  rome: 'photo-1552832230-c0197dd311b5.jpg',
  florence: 'photo-1529260830199-42c24126f198.jpg',
  venice: 'photo-1516483638261-f4dbaf036963.jpg',
  maldives: 'photo-1514282401047-d79a71a590e8.jpg',
  swiss: 'photo-1506905925346-21bda4d32df4.jpg',
  switzerland: 'photo-1530122037265-a5f1f91d3b99.jpg',
  zermatt: 'photo-1506905925346-21bda4d32df4.jpg',
  matterhorn: 'photo-1530122037265-a5f1f91d3b99.jpg',
  interlaken: 'photo-1476514525535-07fb3b4ae5f1.jpg',
  newyork: 'photo-1496442226666-8d4d0e62e6e9.jpg',
  manhattan: 'photo-1534430480872-3498386e7856.jpg',
  niagara: 'photo-1534430480872-3498386e7856.jpg',
  singapore: 'photo-1525625293386-3f8f99389edd.jpg',
};
const FLK = (...keywords) => {
  const key = keywords.map((k) => k.toLowerCase()).find((k) => LOCAL_MAP[k]);
  return `/assets/images/${LOCAL_MAP[key] || 'photo-1537996194471-e657df975ab4.jpg'}`;
};

// ── Destination definitions ─────────────────────────────────────────────────
const destinations = [
  {
    name: 'Bali',
    country: 'Indonesia',
    description:
      'Tropical island paradise of forested volcanic mountains, iconic rice paddies, and coral reefs. ' +
      'Bali blends pristine beaches with a rich spiritual culture of daily temple ceremonies and traditional dance.',
    images: [FLK('bali', 'beach'), FLK('bali', 'temple')],
    tags: ['beach', 'nature', 'culture', 'spiritual'],
    bestSeasons: ['April', 'May', 'June', 'September'],
    avgBudgetPerDay: 3500,
    location: { lat: -8.3405, lng: 115.092 },
  },
  {
    name: 'Rajasthan',
    country: 'India',
    description:
      'Land of kings — majestic forts, opulent palaces, camel-dotted deserts, and vibrant bazaars. ' +
      'From Jaipur\'s pink city streets to Udaipur\'s lake palaces, Rajasthan is India\'s most regal state.',
    images: [FLK('rajasthan', 'palace'), FLK('jaipur', 'fort')],
    tags: ['heritage', 'desert', 'culture', 'architecture'],
    bestSeasons: ['October', 'November', 'February', 'March'],
    avgBudgetPerDay: 2200,
    location: { lat: 27.0238, lng: 74.2179 },
  },
  {
    name: 'Santorini',
    country: 'Greece',
    description:
      'Iconic cycladic island with white-washed villages, blue-domed churches, and dramatic caldera views. ' +
      'Santorini offers world-class sunsets over the Aegean, volcanic beaches, and exceptional local wine.',
    images: [FLK('santorini', 'greece'), FLK('santorini', 'sunset')],
    tags: ['beach', 'romantic', 'luxury', 'scenic'],
    bestSeasons: ['May', 'June', 'September', 'October'],
    avgBudgetPerDay: 8500,
    location: { lat: 36.3932, lng: 25.4615 },
  },
  {
    name: 'Paris',
    country: 'France',
    description:
      'The City of Light enchants with the Eiffel Tower, the Louvre\'s priceless art, and legendary cuisine. ' +
      'Paris sets the global standard for fashion, romance, café culture, and architectural beauty.',
    images: [FLK('paris', 'eiffel'), FLK('paris', 'france')],
    tags: ['culture', 'romantic', 'art', 'luxury'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 10000,
    location: { lat: 48.8566, lng: 2.3522 },
  },
  {
    name: 'Tokyo',
    country: 'Japan',
    description:
      'A futuristic metropolis where ancient temples and neon-lit skyscrapers coexist seamlessly. ' +
      'Tokyo is a world capital of food, technology, street fashion, and pop culture unlike anywhere else.',
    images: [FLK('tokyo', 'japan'), FLK('tokyo', 'city')],
    tags: ['culture', 'food', 'modern', 'urban'],
    bestSeasons: ['March', 'April', 'October', 'November'],
    avgBudgetPerDay: 7000,
    location: { lat: 35.6762, lng: 139.6503 },
  },
  {
    name: 'Dubai',
    country: 'UAE',
    description:
      'A dazzling desert city of record-breaking skyscrapers, luxury malls, and golden sand dunes. ' +
      'Dubai seamlessly blends Bedouin traditions with 21st-century ambition and world-class hospitality.',
    images: [FLK('dubai', 'skyline'), FLK('dubai', 'burj')],
    tags: ['luxury', 'modern', 'desert', 'shopping'],
    bestSeasons: ['November', 'December', 'February', 'March'],
    avgBudgetPerDay: 12000,
    location: { lat: 25.2048, lng: 55.2708 },
  },
  {
    name: 'Bangkok',
    country: 'Thailand',
    description:
      'Thailand\'s vibrant capital pulses with ornate temples, legendary street food, and electric night markets. ' +
      'Bangkok offers a fascinating contrast of sacred Buddhist culture and non-stop urban energy.',
    images: [FLK('bangkok', 'temple'), FLK('bangkok', 'thailand')],
    tags: ['culture', 'food', 'temple', 'nightlife'],
    bestSeasons: ['November', 'December', 'January', 'February'],
    avgBudgetPerDay: 3000,
    location: { lat: 13.7563, lng: 100.5018 },
  },
  {
    name: 'Rome',
    country: 'Italy',
    description:
      'The Eternal City is an open-air museum of ancient ruins, Renaissance masterpieces, and baroque fountains. ' +
      'From the Colosseum to the Vatican, Rome rewards every traveller with millennia of layered history.',
    images: [FLK('rome', 'colosseum'), FLK('rome', 'italy')],
    tags: ['heritage', 'culture', 'food', 'architecture'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 8000,
    location: { lat: 41.9028, lng: 12.4964 },
  },
  {
    name: 'Maldives',
    country: 'Maldives',
    description:
      'An archipelago of 1,200 coral islands offering the world\'s most pristine turquoise lagoons. ' +
      'The Maldives is the ultimate barefoot luxury escape for diving, snorkelling, and overwater bungalow living.',
    images: [FLK('maldives', 'beach'), FLK('maldives', 'ocean')],
    tags: ['beach', 'luxury', 'diving', 'romantic'],
    bestSeasons: ['November', 'December', 'March', 'April'],
    avgBudgetPerDay: 20000,
    location: { lat: 3.2028, lng: 73.2207 },
  },
  {
    name: 'Swiss Alps',
    country: 'Switzerland',
    description:
      'Dramatic Alpine scenery of snow-capped peaks, glacial lakes, and picture-perfect mountain villages. ' +
      'Whether skiing in winter or hiking in summer, the Swiss Alps deliver breathtaking views year-round.',
    images: [FLK('swiss', 'alps'), FLK('switzerland', 'mountain')],
    tags: ['nature', 'adventure', 'skiing', 'scenic'],
    bestSeasons: ['December', 'January', 'July', 'August'],
    avgBudgetPerDay: 18000,
    location: { lat: 46.8182, lng: 8.2275 },
  },
  {
    name: 'New York',
    country: 'USA',
    description:
      'The city that never sleeps — Times Square, Central Park, world-class museums, and a dining scene spanning every cuisine. ' +
      'New York\'s sheer scale and relentless energy make it unlike any other city on earth.',
    images: [FLK('newyork', 'skyline'), FLK('manhattan', 'nyc')],
    tags: ['urban', 'culture', 'food', 'shopping'],
    bestSeasons: ['April', 'May', 'September', 'October'],
    avgBudgetPerDay: 14000,
    location: { lat: 40.7128, lng: -74.006 },
  },
  {
    name: 'Singapore',
    country: 'Singapore',
    description:
      'A gleaming city-state where futuristic architecture meets lush gardens and exceptional food from every Asian cuisine. ' +
      'Singapore is Southeast Asia\'s gateway hub and a remarkable destination in its own right.',
    images: [FLK('singapore', 'marina'), FLK('singapore', 'city')],
    tags: ['urban', 'food', 'modern', 'culture'],
    bestSeasons: ['February', 'March', 'July', 'August'],
    avgBudgetPerDay: 9000,
    location: { lat: 1.3521, lng: 103.8198 },
  },
];

// ── Places (hotels + restaurants) ──────────────────────────────────────────
const PLACES_BY_DEST = {
  Bali: [
    { type: 'hotel',      name: 'Four Seasons Resort Bali at Sayan',  priceRange: '$$$$', rating: 4.8, location: { lat: -8.5069, lng: 115.2625 } },
    { type: 'hotel',      name: 'COMO Uma Ubud',                       priceRange: '$$$',  rating: 4.6, location: { lat: -8.5106, lng: 115.2630 } },
    { type: 'hotel',      name: 'The Layar Private Villas',             priceRange: '$$$$', rating: 4.7, location: { lat: -8.6906, lng: 115.1648 } },
    { type: 'restaurant', name: 'Locavore',                             priceRange: '$$$$', rating: 4.8, location: { lat: -8.5068, lng: 115.2609 } },
    { type: 'restaurant', name: 'Sarong Restaurant',                    priceRange: '$$$',  rating: 4.5, location: { lat: -8.6793, lng: 115.1559 } },
    { type: 'restaurant', name: 'Warung Mak Beng',                      priceRange: '$',    rating: 4.6, location: { lat: -8.7181, lng: 115.2150 } },
    { type: 'restaurant', name: 'KU DE TA',                             priceRange: '$$$',  rating: 4.3, location: { lat: -8.6870, lng: 115.1600 } },
  ],
  Rajasthan: [
    { type: 'hotel',      name: 'Umaid Bhawan Palace',                  priceRange: '$$$$', rating: 4.9, location: { lat: 26.2924, lng: 73.0554 } },
    { type: 'hotel',      name: 'The Oberoi Rajvilas',                  priceRange: '$$$$', rating: 4.8, location: { lat: 26.9124, lng: 75.7876 } },
    { type: 'hotel',      name: 'Samode Haveli',                        priceRange: '$$$',  rating: 4.7, location: { lat: 26.9279, lng: 75.8265 } },
    { type: 'restaurant', name: 'Suvarna Mahal',                        priceRange: '$$$',  rating: 4.6, location: { lat: 26.9124, lng: 75.7873 } },
    { type: 'restaurant', name: 'Jaipur Modern',                        priceRange: '$$$',  rating: 4.4, location: { lat: 26.9062, lng: 75.7872 } },
    { type: 'restaurant', name: 'Laxmi Misthan Bhandar',               priceRange: '$',    rating: 4.7, location: { lat: 26.9238, lng: 75.8267 } },
    { type: 'restaurant', name: 'Peacock Rooftop Restaurant',          priceRange: '$$',   rating: 4.3, location: { lat: 26.9220, lng: 75.8239 } },
  ],
  Santorini: [
    { type: 'hotel',      name: 'Katikies Hotel',                       priceRange: '$$$$', rating: 4.9, location: { lat: 36.4618, lng: 25.3760 } },
    { type: 'hotel',      name: 'Mystique Hotel',                       priceRange: '$$$$', rating: 4.8, location: { lat: 36.4629, lng: 25.3755 } },
    { type: 'hotel',      name: 'Chromata Hotel',                       priceRange: '$$$',  rating: 4.6, location: { lat: 36.4640, lng: 25.3720 } },
    { type: 'restaurant', name: 'Selene',                               priceRange: '$$$',  rating: 4.7, location: { lat: 36.4565, lng: 25.3811 } },
    { type: 'restaurant', name: 'Metaxy Mas',                           priceRange: '$$$',  rating: 4.8, location: { lat: 36.3720, lng: 25.4819 } },
    { type: 'restaurant', name: "Lucky's Souvlakis",                   priceRange: '$',    rating: 4.4, location: { lat: 36.4170, lng: 25.4320 } },
    { type: 'restaurant', name: 'Koukoumavlos',                         priceRange: '$$$$', rating: 4.5, location: { lat: 36.4625, lng: 25.3758 } },
  ],
  Paris: [
    { type: 'hotel',      name: 'Le Bristol Paris',                     priceRange: '$$$$', rating: 4.9, location: { lat: 48.8743, lng: 2.3125 } },
    { type: 'hotel',      name: 'Hôtel de Crillon',                     priceRange: '$$$$', rating: 4.8, location: { lat: 48.8671, lng: 2.3214 } },
    { type: 'hotel',      name: 'Hôtel des Grands Boulevards',          priceRange: '$$$',  rating: 4.6, location: { lat: 48.8679, lng: 2.3460 } },
    { type: 'restaurant', name: 'Le Jules Verne (Eiffel Tower)',        priceRange: '$$$$', rating: 4.6, location: { lat: 48.8582, lng: 2.2945 } },
    { type: 'restaurant', name: 'Septime',                              priceRange: '$$$',  rating: 4.8, location: { lat: 48.8528, lng: 2.3790 } },
    { type: 'restaurant', name: 'L\'As du Fallafel',                   priceRange: '$',    rating: 4.5, location: { lat: 48.8573, lng: 2.3528 } },
    { type: 'restaurant', name: 'Café de Flore',                       priceRange: '$$$',  rating: 4.3, location: { lat: 48.8540, lng: 2.3327 } },
  ],
  Tokyo: [
    { type: 'hotel',      name: 'Park Hyatt Tokyo',                     priceRange: '$$$$', rating: 4.8, location: { lat: 35.6866, lng: 139.6927 } },
    { type: 'hotel',      name: 'Aman Tokyo',                           priceRange: '$$$$', rating: 4.9, location: { lat: 35.6840, lng: 139.7655 } },
    { type: 'hotel',      name: 'Shinjuku Granbell Hotel',              priceRange: '$$$',  rating: 4.5, location: { lat: 35.6924, lng: 139.7023 } },
    { type: 'restaurant', name: 'Sukiyabashi Jiro Honten',              priceRange: '$$$$', rating: 4.9, location: { lat: 35.6718, lng: 139.7640 } },
    { type: 'restaurant', name: 'Ichiran Ramen Shibuya',                priceRange: '$',    rating: 4.7, location: { lat: 35.6598, lng: 139.7006 } },
    { type: 'restaurant', name: 'Gonpachi Nishi-Azabu',                 priceRange: '$$$',  rating: 4.4, location: { lat: 35.6626, lng: 139.7258 } },
    { type: 'restaurant', name: 'Narisawa',                             priceRange: '$$$$', rating: 4.8, location: { lat: 35.6712, lng: 139.7261 } },
  ],
  Dubai: [
    { type: 'hotel',      name: 'Burj Al Arab Jumeirah',               priceRange: '$$$$', rating: 4.9, location: { lat: 25.1412, lng: 55.1853 } },
    { type: 'hotel',      name: 'Atlantis The Palm',                    priceRange: '$$$$', rating: 4.7, location: { lat: 25.1304, lng: 55.1172 } },
    { type: 'hotel',      name: 'Address Downtown Dubai',               priceRange: '$$$',  rating: 4.6, location: { lat: 25.1973, lng: 55.2796 } },
    { type: 'restaurant', name: 'Nobu Dubai',                           priceRange: '$$$$', rating: 4.6, location: { lat: 25.1290, lng: 55.1155 } },
    { type: 'restaurant', name: 'Al Hadheerah, Bab Al Shams',          priceRange: '$$$',  rating: 4.5, location: { lat: 24.8340, lng: 55.1561 } },
    { type: 'restaurant', name: 'Ravi Restaurant',                      priceRange: '$',    rating: 4.4, location: { lat: 25.2384, lng: 55.2892 } },
    { type: 'restaurant', name: 'Pierchic',                             priceRange: '$$$$', rating: 4.5, location: { lat: 25.1288, lng: 55.1839 } },
  ],
  Bangkok: [
    { type: 'hotel',      name: 'Mandarin Oriental Bangkok',            priceRange: '$$$$', rating: 4.9, location: { lat: 13.7240, lng: 100.5155 } },
    { type: 'hotel',      name: 'The Peninsula Bangkok',                priceRange: '$$$$', rating: 4.8, location: { lat: 13.7238, lng: 100.5143 } },
    { type: 'hotel',      name: 'Hotel Muse Bangkok',                   priceRange: '$$$',  rating: 4.5, location: { lat: 13.7458, lng: 100.5480 } },
    { type: 'restaurant', name: 'Bo.lan',                               priceRange: '$$$$', rating: 4.7, location: { lat: 13.7313, lng: 100.5690 } },
    { type: 'restaurant', name: 'Jay Fai',                              priceRange: '$$$',  rating: 4.8, location: { lat: 13.7557, lng: 100.5031 } },
    { type: 'restaurant', name: 'Thip Samai Pad Thai',                  priceRange: '$',    rating: 4.6, location: { lat: 13.7545, lng: 100.5025 } },
    { type: 'restaurant', name: 'Chet Si Phya (Boat Noodles)',          priceRange: '$',    rating: 4.4, location: { lat: 13.7450, lng: 100.4940 } },
  ],
  Rome: [
    { type: 'hotel',      name: 'Hotel de Russie',                      priceRange: '$$$$', rating: 4.8, location: { lat: 41.9093, lng: 12.4766 } },
    { type: 'hotel',      name: 'J.K. Place Roma',                      priceRange: '$$$$', rating: 4.7, location: { lat: 41.9028, lng: 12.4798 } },
    { type: 'hotel',      name: 'Relais & Châteaux Hotel Campo Marzio', priceRange: '$$$',  rating: 4.5, location: { lat: 41.9026, lng: 12.4745 } },
    { type: 'restaurant', name: 'La Pergola (Cavalieri Hotel)',         priceRange: '$$$$', rating: 4.8, location: { lat: 41.9101, lng: 12.4466 } },
    { type: 'restaurant', name: 'Tonnarello in Trastevere',             priceRange: '$$',   rating: 4.4, location: { lat: 41.8875, lng: 12.4699 } },
    { type: 'restaurant', name: 'Pizzarium Bonci',                      priceRange: '$',    rating: 4.7, location: { lat: 41.9063, lng: 12.4567 } },
    { type: 'restaurant', name: 'Supplì Roma',                          priceRange: '$',    rating: 4.5, location: { lat: 41.8903, lng: 12.4727 } },
  ],
  Maldives: [
    { type: 'hotel',      name: 'Soneva Jani',                          priceRange: '$$$$', rating: 4.9, location: { lat: 5.6252, lng: 73.5106 } },
    { type: 'hotel',      name: 'COMO Cocoa Island',                    priceRange: '$$$$', rating: 4.8, location: { lat: 3.9524, lng: 73.4185 } },
    { type: 'hotel',      name: 'Cinnamon Hakuraa Huraa',               priceRange: '$$$',  rating: 4.4, location: { lat: 3.5271, lng: 72.9754 } },
    { type: 'restaurant', name: 'Mihiree Mithaa (Four Seasons Kuda)',   priceRange: '$$$$', rating: 4.7, location: { lat: 4.0721, lng: 73.5330 } },
    { type: 'restaurant', name: 'Ithaa Undersea Restaurant (Conrad)',   priceRange: '$$$$', rating: 4.6, location: { lat: 3.7583, lng: 72.8374 } },
    { type: 'restaurant', name: 'Falhumaa (Cheval Blanc Randheli)',     priceRange: '$$$$', rating: 4.5, location: { lat: 5.5944, lng: 73.7012 } },
    { type: 'restaurant', name: 'Raa Atoll Dining',                     priceRange: '$$$',  rating: 4.3, location: { lat: 5.6000, lng: 73.0000 } },
  ],
  'Swiss Alps': [
    { type: 'hotel',      name: 'The Omnia Zermatt',                    priceRange: '$$$$', rating: 4.8, location: { lat: 46.0207, lng: 7.7491 } },
    { type: 'hotel',      name: 'Victoria Jungfrau Grand Hotel & Spa',  priceRange: '$$$$', rating: 4.7, location: { lat: 46.6862, lng: 7.8628 } },
    { type: 'hotel',      name: 'Kulm Hotel St. Moritz',                priceRange: '$$$$', rating: 4.6, location: { lat: 46.4983, lng: 9.8418 } },
    { type: 'restaurant', name: 'Chez Vrony, Zermatt',                  priceRange: '$$$',  rating: 4.7, location: { lat: 46.0205, lng: 7.7515 } },
    { type: 'restaurant', name: 'Restaurant Kronenstübli',              priceRange: '$$$$', rating: 4.6, location: { lat: 46.4990, lng: 9.8428 } },
    { type: 'restaurant', name: 'Zunfthaus zur Waag, Zurich',           priceRange: '$$$',  rating: 4.4, location: { lat: 47.3700, lng: 8.5430 } },
    { type: 'restaurant', name: 'Hütte (Alpine Fondue Hut)',            priceRange: '$$',   rating: 4.5, location: { lat: 46.0210, lng: 7.7497 } },
  ],
  'New York': [
    { type: 'hotel',      name: 'The Plaza Hotel',                      priceRange: '$$$$', rating: 4.7, location: { lat: 40.7646, lng: -73.9745 } },
    { type: 'hotel',      name: 'Eleven Howard',                        priceRange: '$$$',  rating: 4.6, location: { lat: 40.7255, lng: -74.0064 } },
    { type: 'hotel',      name: 'The Williamsburg Hotel',               priceRange: '$$$',  rating: 4.4, location: { lat: 40.7128, lng: -73.9607 } },
    { type: 'restaurant', name: 'Le Bernardin',                         priceRange: '$$$$', rating: 4.9, location: { lat: 40.7615, lng: -73.9820 } },
    { type: 'restaurant', name: 'Katz\'s Delicatessen',                 priceRange: '$$',   rating: 4.6, location: { lat: 40.7223, lng: -73.9873 } },
    { type: 'restaurant', name: 'Xi\'an Famous Foods',                  priceRange: '$',    rating: 4.5, location: { lat: 40.7155, lng: -73.9970 } },
    { type: 'restaurant', name: 'Peter Luger Steak House',              priceRange: '$$$$', rating: 4.7, location: { lat: 40.7099, lng: -73.9619 } },
  ],
  Singapore: [
    { type: 'hotel',      name: 'Marina Bay Sands',                     priceRange: '$$$$', rating: 4.8, location: { lat: 1.2834, lng: 103.8607 } },
    { type: 'hotel',      name: 'Capella Singapore (Sentosa)',          priceRange: '$$$$', rating: 4.9, location: { lat: 1.2494, lng: 103.8290 } },
    { type: 'hotel',      name: 'The Warehouse Hotel',                  priceRange: '$$$',  rating: 4.6, location: { lat: 1.2870, lng: 103.8397 } },
    { type: 'restaurant', name: 'Odette (National Gallery)',            priceRange: '$$$$', rating: 4.9, location: { lat: 1.2899, lng: 103.8519 } },
    { type: 'restaurant', name: 'Newton Food Centre (Hawker)',          priceRange: '$',    rating: 4.4, location: { lat: 1.3122, lng: 103.8380 } },
    { type: 'restaurant', name: 'Jumbo Seafood (Clarke Quay)',         priceRange: '$$$',  rating: 4.5, location: { lat: 1.2904, lng: 103.8466 } },
    { type: 'restaurant', name: 'Lau Pa Sat Festival Market',          priceRange: '$',    rating: 4.3, location: { lat: 1.2806, lng: 103.8506 } },
  ],
};

const buildPlaces = (destId, destName) =>
  (PLACES_BY_DEST[destName] || []).map((p) => ({
    ...p,
    destinationId: destId,
    images: [FLK(destName.toLowerCase().replace(/\s+/g, ''), p.type)],
  }));

// ── Seed runner ──────────────────────────────────────────────────────────────
const seed = async () => {
  await connectDB();

  const FRESH = process.argv.includes('--fresh');

  if (FRESH) {
    await Destination.deleteMany({});
    await Place.deleteMany({});
    console.log('--fresh: cleared all destinations and places.');
  } else {
    // Idempotent: delete only the documents we are about to (re)insert.
    const destNames = destinations.map((d) => d.name);
    await Destination.deleteMany({ name: { $in: destNames } });
    const placeNames = Object.values(PLACES_BY_DEST).flatMap((arr) => arr.map((p) => p.name));
    await Place.deleteMany({ name: { $in: placeNames } });
  }

  const insertedDests = await Destination.insertMany(destinations);
  console.log(`Inserted ${insertedDests.length} destinations.`);

  const placeDocs = insertedDests.flatMap((d) => buildPlaces(d._id, d.name));
  const insertedPlaces = await Place.insertMany(placeDocs);
  console.log(`Inserted ${insertedPlaces.length} places.`);

  // Summary
  const [destCount, placeCount, hotelCount, restaurantCount] = await Promise.all([
    Destination.countDocuments(),
    Place.countDocuments(),
    Place.countDocuments({ type: 'hotel' }),
    Place.countDocuments({ type: 'restaurant' }),
  ]);

  console.log('\n--- Collection counts ---');
  console.log(`destinations : ${destCount}`);
  console.log(`places       : ${placeCount}  (${hotelCount} hotels, ${restaurantCount} restaurants)`);

  // Spot-check a couple of image URLs
  const sampleUrls = [
    destinations[0].images[0],
    destinations[3].images[0],
    destinations[8].images[0],
  ];
  console.log('\n--- Sample image URLs (verify these load in browser) ---');
  sampleUrls.forEach((u) => console.log(' ', u));

  await mongoose.disconnect();
  console.log('\nSeed complete. Connection closed.');
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
