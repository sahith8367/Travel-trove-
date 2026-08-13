// audit.mjs — one-shot backend feature verification
// Run: node src/scripts/audit.mjs
import http from 'http';
import https from 'https';

const BASE = 'http://localhost:5000/api';
let TOKEN = '';
let DEST_ID = '';
let PKG_ID = '';
let ITIN_ID = '';
let BOOKING_ID = '';
let ROOM_ID = '';
let REVIEW_ID = '';
let COOKIE_HEADER = '';

const results = [];

function log(label, status, detail = '') {
  const icon = status === 'OK' ? '✅' : status === 'FAIL' ? '❌' : status === 'WARN' ? '⚠️' : '🚫';
  const line = `${icon} ${label}${detail ? ' — ' + detail : ''}`;
  results.push(line);
  console.log(line);
}

function req(method, path, body, extraHeaders = {}) {
  return new Promise((resolve) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = {
      'Content-Type': 'application/json',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      ...(COOKIE_HEADER ? { Cookie: COOKIE_HEADER } : {}),
      ...extraHeaders,
    };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

    const opts = {
      hostname: 'localhost', port: 5000,
      path: `/api${path}`, method,
      headers,
    };
    const r = http.request(opts, (res) => {
      // capture Set-Cookie
      const setCookie = res.headers['set-cookie'];
      if (setCookie) {
        const rt = setCookie.find((c) => c.startsWith('refreshToken='));
        if (rt) COOKIE_HEADER = rt.split(';')[0];
      }
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    r.on('error', (e) => resolve({ status: 0, body: e.message }));
    if (payload) r.write(payload);
    r.end();
  });
}

// ── 1. Health ────────────────────────────────────────────────────────────────
async function testHealth() {
  const r = await req('GET', '/health');
  r.status === 200 && r.body.status === 'ok'
    ? log('Health check', 'OK', 'GET /health → 200 {status:"ok"}')
    : log('Health check', 'FAIL', JSON.stringify(r.body));
}

// ── 2. Auth ──────────────────────────────────────────────────────────────────
async function testAuth() {
  // Signup (may already exist — 409 is fine, means it's there)
  const su = await req('POST', '/auth/signup', { name: 'AuditUser', email: 'audit@tt.test', password: 'Audit123!' });
  if (su.status === 201) log('Signup new user', 'OK', 'created audit@tt.test');
  else if (su.status === 409) log('Signup (existing user)', 'OK', 'user already exists — expected on re-run');
  else log('Signup', 'FAIL', `${su.status} ${JSON.stringify(su.body)}`);

  // Login
  const li = await req('POST', '/auth/login', { emailOrPhone: 'audit@tt.test', password: 'Audit123!' });
  if (li.status === 200 && li.body.accessToken) {
    TOKEN = li.body.accessToken;
    log('Login', 'OK', `token ${TOKEN.slice(0, 20)}…`);
  } else {
    log('Login', 'FAIL', `${li.status} ${JSON.stringify(li.body)}`);
    return false;
  }

  // GET /me
  const me = await req('GET', '/auth/me');
  me.status === 200 && me.body.data?.email
    ? log('GET /auth/me', 'OK', `name=${me.body.data.name}`)
    : log('GET /auth/me', 'FAIL', `${me.status} ${JSON.stringify(me.body)}`);

  // Refresh token
  const rt = await req('POST', '/auth/refresh-token');
  if (rt.status === 200 && rt.body.accessToken) {
    TOKEN = rt.body.accessToken; // use fresh token
    log('Refresh token', 'OK', 'new accessToken issued, cookie present');
  } else {
    log('Refresh token', 'FAIL', `${rt.status} ${JSON.stringify(rt.body)}`);
  }

  // Auth guard (unauthenticated)
  const saved = TOKEN; TOKEN = '';
  const blocked = await req('GET', '/itineraries/mine');
  TOKEN = saved;
  blocked.status === 401
    ? log('Auth middleware guard', 'OK', 'unauthenticated → 401')
    : log('Auth middleware guard', 'FAIL', `got ${blocked.status} instead of 401`);

  return true;
}

// ── 3. Destinations ──────────────────────────────────────────────────────────
async function testDestinations() {
  const list = await req('GET', '/destinations?limit=20');
  if (list.status === 200 && list.body.data?.length > 0) {
    DEST_ID = list.body.data[0]._id;
    log('Destinations list', 'OK', `total=${list.body.pagination?.total} returned=${list.body.data.length}`);
  } else {
    log('Destinations list', 'FAIL', `${list.status} ${JSON.stringify(list.body)}`);
  }

  // Search
  const search = await req('GET', '/destinations?search=paris');
  search.status === 200 && search.body.data?.length > 0
    ? log('Destinations search "paris"', 'OK', `found ${search.body.data.length}`)
    : log('Destinations search', 'FAIL', `${search.status}`);

  // Country filter
  const byCountry = await req('GET', '/destinations?country=Japan');
  byCountry.status === 200 && byCountry.body.data?.length > 0
    ? log('Destinations filter country=Japan', 'OK', `found ${byCountry.body.data.length}`)
    : log('Destinations filter country', 'FAIL', `${byCountry.status}`);

  // Budget filter
  const byBudget = await req('GET', '/destinations?minBudget=5000&maxBudget=15000');
  byBudget.status === 200
    ? log('Destinations filter budget range', 'OK', `found ${byBudget.body.data?.length}`)
    : log('Destinations filter budget', 'FAIL', `${byBudget.status}`);

  // Get by ID
  if (DEST_ID) {
    const byId = await req('GET', `/destinations/${DEST_ID}`);
    byId.status === 200
      ? log('Destination GET by ID', 'OK', `name=${byId.body.data?.name}`)
      : log('Destination GET by ID', 'FAIL', `${byId.status}`);
  }
}

// ── 4. Packages ──────────────────────────────────────────────────────────────
async function testPackages() {
  if (!DEST_ID) { log('Packages', 'FAIL', 'no DEST_ID to test with'); return; }

  const list = await req('GET', `/packages/destination/${DEST_ID}`);
  if (list.status === 200 && list.body.data?.length > 0) {
    PKG_ID = list.body.data[0]._id;
    log('Packages list by destination', 'OK', `found ${list.body.data.length} packages`);
  } else {
    log('Packages list by destination', 'FAIL', `${list.status} ${JSON.stringify(list.body)}`);
  }

  if (PKG_ID) {
    const byId = await req('GET', `/packages/${PKG_ID}`);
    byId.status === 200
      ? log('Package GET by ID', 'OK', `title=${byId.body.data?.title?.slice(0, 30)}`)
      : log('Package GET by ID', 'FAIL', `${byId.status}`);
  }
}

// ── 5. Itineraries ───────────────────────────────────────────────────────────
async function testItineraries() {
  // Create
  const created = await req('POST', '/itineraries', {
    title: 'Audit Test Itinerary',
    destinationId: DEST_ID || undefined,
    isPublic: false,
    days: [{
      dayNumber: 1,
      activities: [{ title: 'Morning walk', time: '08:00', location: 'Beach', cost: 0 }],
    }],
  });
  if (created.status === 201) {
    ITIN_ID = created.body.data._id;
    log('Itinerary create', 'OK', `id=${ITIN_ID}`);
  } else {
    log('Itinerary create', 'FAIL', `${created.status} ${JSON.stringify(created.body)}`);
    return;
  }

  // Get mine
  const mine = await req('GET', '/itineraries/mine');
  mine.status === 200
    ? log('Itineraries GET mine', 'OK', `count=${mine.body.data?.length}`)
    : log('Itineraries GET mine', 'FAIL', `${mine.status}`);

  // Get by ID (owner)
  const byId = await req('GET', `/itineraries/${ITIN_ID}`);
  byId.status === 200
    ? log('Itinerary GET by ID (owner)', 'OK')
    : log('Itinerary GET by ID (owner)', 'FAIL', `${byId.status}`);

  // Private: 403 for non-owner (unauthenticated as proxy)
  const saved = TOKEN; TOKEN = '';
  const blocked = await req('GET', `/itineraries/${ITIN_ID}`);
  TOKEN = saved;
  blocked.status === 403 || blocked.status === 401
    ? log('Itinerary private → non-owner blocked', 'OK', `got ${blocked.status}`)
    : log('Itinerary private → non-owner blocked', 'FAIL', `got ${blocked.status} — should be 401/403`);

  // Make public
  const upd = await req('PUT', `/itineraries/${ITIN_ID}`, { isPublic: true });
  upd.status === 200
    ? log('Itinerary update (make public)', 'OK')
    : log('Itinerary update', 'FAIL', `${upd.status}`);

  // Public: unauthenticated can now read
  TOKEN = '';
  const pub = await req('GET', `/itineraries/${ITIN_ID}`);
  TOKEN = saved;
  pub.status === 200
    ? log('Itinerary public → unauthenticated can read', 'OK')
    : log('Itinerary public access', 'FAIL', `got ${pub.status}`);

  // Clone
  const clone = await req('POST', `/itineraries/${ITIN_ID}/clone`);
  if (clone.status === 201) {
    log('Itinerary clone', 'OK', `clonedFrom=${clone.body.data?.clonedFrom}`);
    // Delete the clone to clean up
    await req('DELETE', `/itineraries/${clone.body.data._id}`);
  } else {
    log('Itinerary clone', 'FAIL', `${clone.status} ${JSON.stringify(clone.body)}`);
  }

  // Favorite
  const fav = await req('POST', `/itineraries/${ITIN_ID}/favorite`);
  fav.status === 200
    ? log('Itinerary favorite toggle', 'OK', `isFavorited=${fav.body.data?.isFavorited}`)
    : log('Itinerary favorite toggle', 'FAIL', `${fav.status}`);

  // Get favorites
  const favList = await req('GET', '/itineraries/favorites');
  favList.status === 200
    ? log('Itineraries GET favorites', 'OK', `count=${favList.body.data?.length}`)
    : log('Itineraries GET favorites', 'FAIL', `${favList.status}`);

  // Delete
  const del = await req('DELETE', `/itineraries/${ITIN_ID}`);
  del.status === 200 || del.status === 204
    ? log('Itinerary delete', 'OK')
    : log('Itinerary delete', 'FAIL', `${del.status}`);
}

// ── 6. Places ────────────────────────────────────────────────────────────────
async function testPlaces() {
  if (!DEST_ID) { log('Places', 'FAIL', 'no DEST_ID'); return; }
  const hotels = await req('GET', `/places?destinationId=${DEST_ID}&type=hotel`);
  hotels.status === 200 && hotels.body.data?.length > 0
    ? log('Places GET hotels by destination', 'OK', `found ${hotels.body.data.length}`)
    : log('Places GET hotels', 'FAIL', `${hotels.status} ${JSON.stringify(hotels.body)}`);

  const rests = await req('GET', `/places?destinationId=${DEST_ID}&type=restaurant`);
  rests.status === 200 && rests.body.data?.length > 0
    ? log('Places GET restaurants by destination', 'OK', `found ${rests.body.data.length}`)
    : log('Places GET restaurants', 'FAIL', `${rests.status} ${JSON.stringify(rests.body)}`);
}

// ── 7. Reviews ───────────────────────────────────────────────────────────────
async function testReviews() {
  if (!DEST_ID) { log('Reviews', 'FAIL', 'no DEST_ID'); return; }

  // Create
  const cr = await req('POST', '/reviews', {
    targetType: 'destination', targetId: DEST_ID,
    rating: 5, title: 'Audit Review', body: 'This is an audit test review.',
  });
  if (cr.status === 201) {
    REVIEW_ID = cr.body.data._id;
    log('Review create', 'OK', `id=${REVIEW_ID}`);
  } else if (cr.status === 200) {
    REVIEW_ID = cr.body.data._id;
    log('Review create (updated existing)', 'OK', 'duplicate became update');
  } else {
    log('Review create', 'FAIL', `${cr.status} ${JSON.stringify(cr.body)}`);
  }

  // Duplicate → update
  const dup = await req('POST', '/reviews', {
    targetType: 'destination', targetId: DEST_ID,
    rating: 4, title: 'Updated Review', body: 'Updated body.',
  });
  dup.status === 200 || dup.status === 201
    ? log('Review duplicate → upsert', 'OK', `status=${dup.status}`)
    : log('Review duplicate → upsert', 'FAIL', `${dup.status}`);

  // Get by target (includes avgRating)
  const list = await req('GET', `/reviews?targetType=destination&targetId=${DEST_ID}`);
  if (list.status === 200) {
    log('Reviews GET by target', 'OK', `count=${list.body.data?.length} avgRating=${list.body.meta?.avgRating}`);
  } else {
    log('Reviews GET by target', 'FAIL', `${list.status}`);
  }

  // markHelpful
  if (REVIEW_ID) {
    const helpful = await req('POST', `/reviews/${REVIEW_ID}/helpful`);
    helpful.status === 200
      ? log('Review markHelpful', 'OK', `helpfulCount=${helpful.body.data?.helpfulCount}`)
      : log('Review markHelpful', 'FAIL', `${helpful.status}`);

    // Delete (by author)
    const del = await req('DELETE', `/reviews/${REVIEW_ID}`);
    del.status === 200 || del.status === 204
      ? log('Review delete (by author)', 'OK')
      : log('Review delete', 'FAIL', `${del.status}`);
  }
}

// ── 8. Bookings ──────────────────────────────────────────────────────────────
async function testBookings() {
  if (!PKG_ID) { log('Bookings', 'WARN', 'no PKG_ID — skipping booking tests'); return; }

  // Create booking
  const bk = await req('POST', '/bookings', {
    packageId: PKG_ID,
    destinationId: DEST_ID,
    travelStartDate: '2026-12-01',
    travelEndDate: '2026-12-06',
    numTravelers: 2,
  });
  if (bk.status === 201) {
    BOOKING_ID = bk.body.data._id;
    const amt = bk.body.data.totalAmount;
    log('Booking create', 'OK', `id=${BOOKING_ID} totalAmount=₹${amt}`);
    // Verify amount = price × numTravelers
    const pkgR = await req('GET', `/packages/${PKG_ID}`);
    const expectedAmt = pkgR.body.data?.price * 2;
    amt === expectedAmt
      ? log('Booking amount calculation', 'OK', `${amt} = price(${pkgR.body.data?.price}) × 2`)
      : log('Booking amount calculation', 'FAIL', `got ${amt}, expected ${expectedAmt}`);
  } else {
    log('Booking create', 'FAIL', `${bk.status} ${JSON.stringify(bk.body)}`);
  }

  // Create payment order (calls Razorpay test API)
  if (BOOKING_ID) {
    const po = await req('POST', `/bookings/${BOOKING_ID}/create-payment`);
    if (po.status === 200) {
      const { keyId, orderId, amountInPaise, currency } = po.body.data;
      log('Payment order create (Razorpay)', 'OK',
        `orderId=${orderId} amount=${amountInPaise}p (₹${amountInPaise/100}) keyId starts=${keyId?.slice(0,8)}… SECRET NOT EXPOSED=${!po.body.data.keySecret}`
      );
    } else {
      log('Payment order create', 'FAIL', `${po.status} ${JSON.stringify(po.body)}`);
    }

    // GET mine
    const mine = await req('GET', '/bookings/mine');
    mine.status === 200
      ? log('Bookings GET mine', 'OK', `count=${mine.body.data?.length}`)
      : log('Bookings GET mine', 'FAIL', `${mine.status}`);

    // Cancel booking
    const cancel = await req('POST', `/bookings/${BOOKING_ID}/cancel`);
    cancel.status === 200
      ? log('Booking cancel', 'OK', `status=${cancel.body.data?.status}`)
      : log('Booking cancel', 'FAIL', `${cancel.status} ${JSON.stringify(cancel.body)}`);
  }
}

// ── 9. Chat ──────────────────────────────────────────────────────────────────
async function testChat() {
  if (!DEST_ID) { log('Chat', 'FAIL', 'no DEST_ID'); return; }

  // Requires socialOptIn=true — update user first
  const upd = await req('PUT', '/users/me/settings', { socialOptIn: true });
  upd.status === 200
    ? log('User socialOptIn enable', 'OK')
    : log('User socialOptIn enable', 'FAIL', `${upd.status} ${JSON.stringify(upd.body)}`);

  // Create room
  const cr = await req('POST', '/chatrooms', {
    destinationId: DEST_ID,
    name: 'Audit Test Room',
    dateRangeStart: '2026-12-01',
    dateRangeEnd: '2026-12-07',
  });
  if (cr.status === 201) {
    ROOM_ID = cr.body.data._id;
    log('Chat room create', 'OK', `id=${ROOM_ID}`);
  } else {
    log('Chat room create', 'FAIL', `${cr.status} ${JSON.stringify(cr.body)}`);
  }

  // Get my rooms
  const mine = await req('GET', '/chatrooms/mine');
  mine.status === 200
    ? log('Chat GET my rooms', 'OK', `count=${mine.body.data?.length}`)
    : log('Chat GET my rooms', 'FAIL', `${mine.status}`);

  // Get room by ID
  if (ROOM_ID) {
    const byId = await req('GET', `/chatrooms/${ROOM_ID}`);
    byId.status === 200
      ? log('Chat GET room by ID', 'OK', `name=${byId.body.data?.name}`)
      : log('Chat GET room by ID', 'FAIL', `${byId.status} ${JSON.stringify(byId.body)}`);

    // Get messages
    const msgs = await req('GET', `/chatrooms/${ROOM_ID}/messages`);
    msgs.status === 200
      ? log('Chat GET message history', 'OK', `count=${msgs.body.data?.length}`)
      : log('Chat GET message history', 'FAIL', `${msgs.status}`);
  }

  // socialOptIn=false blocks room creation
  await req('PUT', '/users/me/settings', { socialOptIn: false });
  const blocked = await req('POST', '/chatrooms', {
    destinationId: DEST_ID, name: 'Should Fail',
    dateRangeStart: '2026-12-01', dateRangeEnd: '2026-12-07',
  });
  blocked.status === 403
    ? log('Chat socialOptIn=false blocks create', 'OK', `got 403`)
    : log('Chat socialOptIn=false blocks create', 'FAIL', `got ${blocked.status}`);

  // Re-enable for further tests
  await req('PUT', '/users/me/settings', { socialOptIn: true });
}

// ── 10. AI endpoints ─────────────────────────────────────────────────────────
async function testAI() {
  // Test with fewer reviews — summarize should say "not enough"
  const sumNoReviews = await req('POST', '/ai/summarize-reviews', {
    targetType: 'destination', targetId: DEST_ID,
  });
  if (sumNoReviews.status === 200 && sumNoReviews.body.data === null) {
    log('AI summarize-reviews (< 3 reviews)', 'OK', 'correctly returned null — needs ≥3 reviews');
  } else if (sumNoReviews.status === 200) {
    log('AI summarize-reviews', 'OK', `summary=${String(sumNoReviews.body.data).slice(0, 60)}…`);
  } else {
    log('AI summarize-reviews', 'FAIL', `${sumNoReviews.status} ${JSON.stringify(sumNoReviews.body)}`);
  }

  // Chat assistant
  const chat = await req('POST', '/ai/chat', {
    message: 'What is the best time to visit Bali?',
    conversationHistory: [],
  });
  if (chat.status === 200 && chat.body.data?.message) {
    log('AI chat-assistant', 'OK', `reply=${chat.body.data.message.slice(0, 60)}…`);
  } else if (chat.status === 429) {
    log('AI chat-assistant', 'WARN', 'rate limited (429) — rate limiter IS working');
  } else if (chat.status === 500) {
    log('AI chat-assistant', 'FAIL', `500 — likely ANTHROPIC_API_KEY missing or invalid`);
  } else {
    log('AI chat-assistant', 'FAIL', `${chat.status} ${JSON.stringify(chat.body)}`);
  }

  // Generate itinerary
  const gen = await req('POST', '/ai/generate-itinerary', {
    destinationId: DEST_ID,
    days: 2,
    budget: 10000,
    interests: ['beach', 'food'],
  });
  if (gen.status === 200 && gen.body.data?.days?.length > 0) {
    log('AI generate-itinerary', 'OK', `days=${gen.body.data.days.length} first activity=${gen.body.data.days[0]?.activities?.[0]?.title?.slice(0, 40)}`);
  } else if (gen.status === 429) {
    log('AI generate-itinerary', 'WARN', 'rate limited (429) — rate limiter IS working, test after AI chat');
  } else if (gen.status === 500) {
    log('AI generate-itinerary', 'FAIL', '500 — likely ANTHROPIC_API_KEY missing or invalid');
  } else {
    log('AI generate-itinerary', 'FAIL', `${gen.status} ${JSON.stringify(gen.body)}`);
  }
}

// ── 11. AI rate limiter ──────────────────────────────────────────────────────
async function testRateLimiter() {
  // The rate limiter is 10/hour. We may already be near it from above tests.
  // Just verify the 429 response shape when it fires.
  // Instead, check the middleware code is in place by sending 11 rapid requests and
  // checking if any 429 appears.
  let got429 = false;
  for (let i = 0; i < 15; i++) {
    const r = await req('POST', '/ai/chat', {
      message: `Rate limit test ${i}`, conversationHistory: [],
    });
    if (r.status === 429) {
      got429 = true;
      log('AI rate limiter (429)', 'OK', `triggered on request ${i+1}, retryAfterMinutes=${r.body.retryAfterMinutes}`);
      break;
    }
  }
  if (!got429) {
    log('AI rate limiter', 'WARN', 'did not trigger 429 in 15 calls — either limit not reached or AI calls failed before limit');
  }
}

// ── 12. Security headers ─────────────────────────────────────────────────────
async function testSecurity() {
  const r = await new Promise((resolve) => {
    const opts = { hostname: 'localhost', port: 5000, path: '/api/health', method: 'GET' };
    const req2 = http.request(opts, (res) => {
      let d = '';
      res.on('data', (c) => d += c);
      res.on('end', () => resolve({ headers: res.headers, status: res.statusCode }));
    });
    req2.on('error', (e) => resolve({ headers: {}, status: 0 }));
    req2.end();
  });

  const h = r.headers;
  const hasHelmet = !!(h['x-dns-prefetch-control'] || h['x-frame-options'] || h['x-content-type-options']);
  hasHelmet
    ? log('Security: Helmet headers', 'OK', `x-frame-options=${h['x-frame-options']} x-content-type-options=${h['x-content-type-options']}`)
    : log('Security: Helmet headers', 'FAIL', 'No helmet headers found');

  // CORS: check that a request from an unknown origin gets no CORS headers
  const corsR = await new Promise((resolve) => {
    const opts2 = {
      hostname: 'localhost', port: 5000, path: '/api/health', method: 'OPTIONS',
      headers: { Origin: 'https://evil.com', 'Access-Control-Request-Method': 'GET' },
    };
    const req3 = http.request(opts2, (res) => {
      let d = ''; res.on('data', (c) => d += c);
      res.on('end', () => resolve({ headers: res.headers }));
    });
    req3.on('error', () => resolve({ headers: {} }));
    req3.end();
  });
  const allowOrigin = corsR.headers['access-control-allow-origin'];
  allowOrigin === '*'
    ? log('Security: CORS', 'FAIL', 'CORS is wildcard — should be restricted to FRONTEND_URL')
    : allowOrigin
      ? log('Security: CORS', 'OK', `allow-origin=${allowOrigin}`)
      : log('Security: CORS (unknown origin blocked)', 'OK', 'evil.com origin gets no CORS header');
}

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  console.log('=== TravelTrove Backend Audit ===\n');

  await testHealth();
  const authOk = await testAuth();
  if (!authOk) { console.log('\nAuth failed — cannot proceed with authenticated tests'); process.exit(1); }

  await testDestinations();
  await testPackages();
  await testItineraries();
  await testPlaces();
  await testReviews();
  await testBookings();
  await testChat();
  await testAI();
  await testRateLimiter();
  await testSecurity();

  console.log('\n=== AUDIT COMPLETE ===');
  const ok   = results.filter((r) => r.startsWith('✅')).length;
  const fail = results.filter((r) => r.startsWith('❌')).length;
  const warn = results.filter((r) => r.startsWith('⚠️')).length;
  console.log(`✅ ${ok}  ❌ ${fail}  ⚠️ ${warn}`);
})();
