import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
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

// ── Package configs ─────────────────────────────────────────────────────────
// Two curated packages per destination with destination-specific details.
const PKG_CONFIGS = {
  Bali: [
    {
      title: 'Bali Temple & Rice Terrace Tour — 5 Days',
      description: 'Explore Ubud\'s iconic Tegallalang rice terraces, sacred Tanah Lot temple, and attend a traditional Kecak fire dance.',
      price: 22000,
      durationDays: 5,
      inclusions: ['Hotel (4-star, Ubud)', 'Daily breakfast', 'Airport transfers', 'Tegallalang terrace tour', 'Tanah Lot sunset visit', 'Kecak dance show'],
      images: [FLK('bali', 'temple'), FLK('bali', 'rice')],
    },
    {
      title: 'Bali Luxury Villa Retreat — 8 Days',
      description: 'Stay in a private infinity pool villa, enjoy Balinese spa treatments, a cooking class, and sunset snorkelling.',
      price: 68000,
      durationDays: 8,
      inclusions: ['Private pool villa (5-star)', 'All meals', 'Private driver', '2 spa sessions', 'Cooking class', 'Sunset snorkelling trip'],
      images: [FLK('bali', 'villa'), FLK('bali', 'spa')],
    },
  ],
  Rajasthan: [
    {
      title: 'Rajasthan Heritage Circuit — 6 Days',
      description: 'Journey through Jaipur\'s Amber Fort, Jodhpur\'s Mehrangarh, and the blue city streets, with a camel safari in the Thar Desert.',
      price: 28000,
      durationDays: 6,
      inclusions: ['Hotel (4-star haveli)', 'Daily breakfast', 'AC sleeper train Jaipur–Jodhpur', 'Fort entry tickets', 'Camel safari', 'Folk dance evening'],
      images: [FLK('rajasthan', 'fort'), FLK('rajasthan', 'camel')],
    },
    {
      title: 'Royal Rajasthan — 10 Days',
      description: 'The grand tour: Jaipur, Pushkar, Jodhpur, Jaisalmer, and the Lake City of Udaipur in heritage palace hotels.',
      price: 85000,
      durationDays: 10,
      inclusions: ['Palace hotels throughout', 'All meals', 'Private AC vehicle', 'Jaisalmer desert camp', 'Udaipur boat ride', 'Guided tours all cities'],
      images: [FLK('rajasthan', 'palace'), FLK('udaipur', 'lake')],
    },
  ],
  Santorini: [
    {
      title: 'Santorini Romance Escape — 5 Days',
      description: 'Explore Oia\'s iconic sunset, take a volcanic caldera boat tour, and indulge in a cliffside wine-tasting experience.',
      price: 55000,
      durationDays: 5,
      inclusions: ['Cliffside hotel (4-star)', 'Daily breakfast', 'Ferry transfers', 'Caldera boat tour', 'Wine tasting', 'Sunset dinner'],
      images: [FLK('santorini', 'oia'), FLK('santorini', 'caldera')],
    },
    {
      title: 'Santorini Luxury Suite — 8 Days',
      description: 'Private cave suite with plunge pool, helicopter island tour, private yacht day, and curated Aegean dining.',
      price: 150000,
      durationDays: 8,
      inclusions: ['Cave suite with plunge pool', 'All meals (Michelin-starred dinners)', 'Private yacht day', 'Helicopter island tour', 'Airport transfers'],
      images: [FLK('santorini', 'luxury'), FLK('santorini', 'yacht')],
    },
  ],
  Paris: [
    {
      title: 'Paris City Highlights — 5 Days',
      description: 'The Eiffel Tower, Louvre, Versailles day-trip, Montmartre, and a Seine river cruise.',
      price: 60000,
      durationDays: 5,
      inclusions: ['Hotel (4-star, central Paris)', 'Daily breakfast', 'Airport transfers', 'Eiffel Tower tickets', 'Louvre skip-the-line', 'Versailles day trip', 'Seine cruise'],
      images: [FLK('paris', 'eiffel'), FLK('paris', 'louvre')],
    },
    {
      title: 'Paris Luxury Experience — 8 Days',
      description: 'Private Paris with a personal guide, boutique Marais hotel, champagne tasting in Champagne, and haute cuisine dinners.',
      price: 180000,
      durationDays: 8,
      inclusions: ['Boutique hotel (5-star)', 'Daily breakfast + 3 gourmet dinners', 'Private guide', 'Champagne day trip', 'Cooking class with a chef', 'Airport transfers'],
      images: [FLK('paris', 'champagne'), FLK('paris', 'cuisine')],
    },
  ],
  Tokyo: [
    {
      title: 'Tokyo Essentials — 6 Days',
      description: 'Shibuya Crossing, Senso-ji in Asakusa, teamLab Planets digital art, a day trip to Nikko, and a sushi-making class.',
      price: 50000,
      durationDays: 6,
      inclusions: ['Hotel (4-star, Shinjuku)', 'Daily breakfast', 'IC card (transport)', 'teamLab Planets ticket', 'Nikko day trip', 'Sushi class'],
      images: [FLK('tokyo', 'shibuya'), FLK('tokyo', 'asakusa')],
    },
    {
      title: 'Japan Multi-City — 10 Days',
      description: 'Tokyo, a bullet-train ride to Kyoto, and an overnight in Osaka — the classic Japan route.',
      price: 110000,
      durationDays: 10,
      inclusions: ['Hotels (4-star throughout)', 'Daily breakfast', 'JR Pass (7-day)', 'Kyoto temple visits', 'Osaka food tour', 'Airport transfers'],
      images: [FLK('kyoto', 'japan'), FLK('osaka', 'japan')],
    },
  ],
  Dubai: [
    {
      title: 'Dubai City Thrills — 5 Days',
      description: 'Burj Khalifa observation deck, Dubai Mall, desert dune bashing, Old Dubai souks, and a dhow cruise.',
      price: 65000,
      durationDays: 5,
      inclusions: ['Hotel (4-star, Downtown)', 'Daily breakfast', 'Burj Khalifa top ticket', 'Desert safari with BBQ dinner', 'Dhow cruise', 'Airport transfers'],
      images: [FLK('dubai', 'burj'), FLK('dubai', 'desert')],
    },
    {
      title: 'Dubai Ultra Luxury — 7 Days',
      description: 'Burj Al Arab stay, private yacht charter, helicopter city tour, and a Michelin-starred dining experience.',
      price: 350000,
      durationDays: 7,
      inclusions: ['Burj Al Arab / Atlantis suite', 'All meals', 'Private yacht (half day)', 'Helicopter tour', 'Private desert camp', 'Chauffeur throughout'],
      images: [FLK('dubai', 'luxury'), FLK('dubai', 'yacht')],
    },
  ],
  Bangkok: [
    {
      title: 'Bangkok & Temples — 4 Days',
      description: 'Grand Palace, Wat Pho, floating markets, Chatuchak Weekend Market, and an evening Chao Phraya river dinner cruise.',
      price: 18000,
      durationDays: 4,
      inclusions: ['Hotel (4-star, Sukhumvit)', 'Daily breakfast', 'Airport transfers', 'Grand Palace & Wat Pho tickets', 'Floating market tour', 'River cruise dinner'],
      images: [FLK('bangkok', 'palace'), FLK('bangkok', 'temple')],
    },
    {
      title: 'Thailand Island Hopper — 9 Days',
      description: 'Bangkok city days followed by a ferry south to Koh Samui or Phuket for beaches, island-hopping, and Thai cooking.',
      price: 55000,
      durationDays: 9,
      inclusions: ['Hotels (4-star throughout)', 'Daily breakfast', 'Bangkok–Koh Samui flights', 'Island day trip', 'Thai cooking class', 'Airport transfers'],
      images: [FLK('thailand', 'beach'), FLK('kohsamui', 'island')],
    },
  ],
  Rome: [
    {
      title: 'Rome in a Week — 7 Days',
      description: 'The Colosseum, Forum, Vatican Museums, Sistine Chapel, Trastevere, and a day trip to Pompeii.',
      price: 55000,
      durationDays: 7,
      inclusions: ['Hotel (4-star, centro storico)', 'Daily breakfast', 'Colosseum skip-the-line', 'Vatican skip-the-line', 'Pompeii day trip', 'Airport transfers'],
      images: [FLK('rome', 'colosseum'), FLK('rome', 'vatican')],
    },
    {
      title: 'Italy Grand Tour — 12 Days',
      description: 'Rome, Florence, and Venice — Italy\'s unmissable trinity by high-speed rail with expert local guides.',
      price: 130000,
      durationDays: 12,
      inclusions: ['Hotels (4-star throughout)', 'Daily breakfast', 'High-speed train passes', 'Guided city tours', 'Uffizi Gallery tickets', 'Venice gondola ride'],
      images: [FLK('florence', 'italy'), FLK('venice', 'italy')],
    },
  ],
  Maldives: [
    {
      title: 'Maldives Beach Escape — 5 Days',
      description: 'Water villa stay, house reef snorkelling, sunset dolphin cruise, and a private beach barbecue.',
      price: 95000,
      durationDays: 5,
      inclusions: ['Overwater water villa (4-star)', 'All meals (full board)', 'Speedboat transfers', 'Snorkelling gear', 'Dolphin cruise', 'Private beach BBQ'],
      images: [FLK('maldives', 'villa'), FLK('maldives', 'snorkel')],
    },
    {
      title: 'Maldives Luxury Overwater — 7 Days',
      description: 'Sunrise-facing overwater suite with glass floor, private butler, scuba diving, and a couples spa retreat.',
      price: 250000,
      durationDays: 7,
      inclusions: ['Sunrise overwater suite (5-star resort)', 'All-inclusive', 'Seaplane transfers', '4 scuba dives', 'Couples spa package', 'Private sunset fishing'],
      images: [FLK('maldives', 'scuba'), FLK('maldives', 'sunset')],
    },
  ],
  'Swiss Alps': [
    {
      title: 'Swiss Alps Winter Ski — 6 Days',
      description: 'Ski Zermatt with views of the Matterhorn, take the Jungfraujoch "Top of Europe" train, and enjoy fondue evenings.',
      price: 120000,
      durationDays: 6,
      inclusions: ['Chalet hotel (4-star)', 'Daily breakfast & dinner', 'Swiss Travel Pass', 'Jungfraujoch rail ticket', 'Ski lift pass (3 days)', 'Airport transfers'],
      images: [FLK('zermatt', 'ski'), FLK('matterhorn', 'snow')],
    },
    {
      title: 'Swiss Grand Rail Tour — 9 Days',
      description: 'The Glacier Express from Zermatt to St. Moritz, Rhine Falls, Lake Geneva, and Interlaken — the ultimate Swiss scenic rail journey.',
      price: 185000,
      durationDays: 9,
      inclusions: ['Hotels (4-star throughout)', 'Daily breakfast', 'Swiss Travel Pass (8-day)', 'Glacier Express 1st class', 'Rhine Falls visit', 'Geneva city tour'],
      images: [FLK('switzerland', 'train'), FLK('interlaken', 'lake')],
    },
  ],
  'New York': [
    {
      title: 'New York City Classic — 5 Days',
      description: 'Empire State Building, Central Park, Times Square, Brooklyn Bridge walk, and a Broadway show.',
      price: 80000,
      durationDays: 5,
      inclusions: ['Hotel (4-star, Midtown)', 'Daily breakfast', 'Airport transfers (JFK/EWR)', 'Empire State tickets', 'Broadway show ticket', 'NYC 5-borough pass'],
      images: [FLK('newyork', 'manhattan'), FLK('newyork', 'broadway')],
    },
    {
      title: 'NYC & Niagara Falls — 8 Days',
      description: 'Best of New York City plus a day trip to majestic Niagara Falls and a Hudson Valley scenic drive.',
      price: 140000,
      durationDays: 8,
      inclusions: ['Hotels (4-star)', 'Daily breakfast', 'Airport transfers', 'Niagara day trip', 'Statue of Liberty ferry', 'Manhattan helicopter tour'],
      images: [FLK('niagara', 'falls'), FLK('newyork', 'helicopter')],
    },
  ],
  Singapore: [
    {
      title: 'Singapore Highlights — 4 Days',
      description: 'Gardens by the Bay, Marina Bay Sands SkyPark, Sentosa Island, and Singapore\'s legendary hawker centres.',
      price: 45000,
      durationDays: 4,
      inclusions: ['Hotel (4-star, Marina Bay)', 'Daily breakfast', 'Airport transfers', 'Gardens by the Bay tickets', 'SkyPark observation deck', 'Sentosa day pass'],
      images: [FLK('singapore', 'gardens'), FLK('singapore', 'marina')],
    },
    {
      title: 'Singapore & Bali Combo — 9 Days',
      description: '4 nights in Singapore followed by 5 nights in Bali — two of Southeast Asia\'s finest destinations in one trip.',
      price: 90000,
      durationDays: 9,
      inclusions: ['Hotels (4-star throughout)', 'Daily breakfast', 'Singapore–Bali flights', 'City tours both destinations', 'Bali temple & rice terrace visit', 'All airport transfers'],
      images: [FLK('singapore', 'city'), FLK('bali', 'beach')],
    },
  ],
};

const buildPackages = (destId, destName) => {
  const configs = PKG_CONFIGS[destName];
  if (configs) {
    return configs.map((c) => ({ destinationId: destId, ...c }));
  }
  // Fallback (shouldn't reach here with the 12 destinations above)
  return [
    {
      destinationId: destId,
      title: `${destName} Explorer — 5 Days`,
      description: `A curated 5-day itinerary covering the best highlights of ${destName}.`,
      price: 25000,
      durationDays: 5,
      inclusions: ['Hotel (4-star)', 'Daily breakfast', 'Airport transfers', 'Guided city tour'],
      images: [FLK(destName.toLowerCase())],
    },
    {
      destinationId: destId,
      title: `${destName} Luxury Escape — 8 Days`,
      description: `Premium 8-day package with hand-picked luxury stays and private transfers in ${destName}.`,
      price: 75000,
      durationDays: 8,
      inclusions: ['Hotel (5-star)', 'All meals', 'Private transfers', 'Spa session', 'Sunset cruise'],
      images: [FLK(destName.toLowerCase(), 'luxury')],
    },
  ];
};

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
    await Package.deleteMany({});
    await Place.deleteMany({});
    console.log('--fresh: cleared all destinations, packages, and places.');
  } else {
    // Idempotent: delete only the documents we are about to (re)insert.
    const destNames = destinations.map((d) => d.name);
    await Destination.deleteMany({ name: { $in: destNames } });
    const pkgTitles = Object.values(PKG_CONFIGS).flatMap((ps) => ps.map((p) => p.title));
    await Package.deleteMany({ title: { $in: pkgTitles } });
    const placeNames = Object.values(PLACES_BY_DEST).flatMap((arr) => arr.map((p) => p.name));
    await Place.deleteMany({ name: { $in: placeNames } });
  }

  const insertedDests = await Destination.insertMany(destinations);
  console.log(`Inserted ${insertedDests.length} destinations.`);

  const packageDocs = insertedDests.flatMap((d) => buildPackages(d._id, d.name));
  const insertedPkgs = await Package.insertMany(packageDocs);
  console.log(`Inserted ${insertedPkgs.length} packages.`);

  const placeDocs = insertedDests.flatMap((d) => buildPlaces(d._id, d.name));
  const insertedPlaces = await Place.insertMany(placeDocs);
  console.log(`Inserted ${insertedPlaces.length} places.`);

  // Summary
  const [destCount, pkgCount, placeCount, hotelCount, restaurantCount] = await Promise.all([
    Destination.countDocuments(),
    Package.countDocuments(),
    Place.countDocuments(),
    Place.countDocuments({ type: 'hotel' }),
    Place.countDocuments({ type: 'restaurant' }),
  ]);

  console.log('\n--- Collection counts ---');
  console.log(`destinations : ${destCount}`);
  console.log(`packages     : ${pkgCount}`);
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
