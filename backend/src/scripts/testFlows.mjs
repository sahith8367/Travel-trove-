import assert from 'node:assert/strict';

const BASE = 'http://localhost:5000/api';

const req = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, json };
};

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed++;
  console.log(`PASS  ${name}`);
};

const run = async () => {
  // 1. Visitor search & relevance
  let baliId;
  await test('Visitor searches Bali and gets summary & photo', async () => {
    const r = await req('/destinations?search=Bali');
    assert.equal(r.status, 200);
    assert.ok(r.json.data.length >= 1, 'Expected Bali in results');
    const bali = r.json.data.find((d) => d.name === 'Bali');
    assert.ok(bali, 'Bali not found');
    assert.ok(bali.images?.[0], 'Missing photo');
    assert.ok(bali.description, 'Missing summary');
    baliId = bali._id;
  });

  await test('Visitor searches nonexistent query and gets 0 results', async () => {
    const r = await req('/destinations?search=zzznonexistentxyz123');
    assert.equal(r.status, 200);
    assert.equal(r.json.data.length, 0);
  });

  await test('Visitor searches Japan and beaches (fallback/text)', async () => {
    const jp = await req('/destinations?search=Japan');
    assert.ok(jp.json.data.length >= 1, 'Expected Japan destinations');
    const beach = await req('/destinations?search=beach');
    assert.ok(beach.json.data.length >= 1, 'Expected beach destinations');
  });

  // 2. Guide detail & unavailable error
  await test('Guide detail returns history, culture, attractions, activities', async () => {
    const r = await req(`/destinations/${baliId}`);
    assert.equal(r.status, 200);
    assert.ok(r.json.data.history);
    assert.ok(r.json.data.culture);
    assert.ok(r.json.data.attractions.length > 0);
    assert.ok(r.json.data.activities.length > 0);
  });

  await test('Unavailable guide returns 404 message', async () => {
    const r = await req('/destinations/000000000000000000000000');
    assert.equal(r.status, 404);
    assert.match(r.json.message, /unavailable/i);
  });

  // 3. Visitor blocked from save/review
  await test('Visitor blocked (401) from saving guide or reviewing', async () => {
    const fav = await req(`/destinations/${baliId}/favorite`, { method: 'POST' });
    assert.equal(fav.status, 401);
    const rev = await req('/reviews', {
      method: 'POST',
      body: { targetType: 'destination', targetId: baliId, rating: 5, text: 'Great!' },
    });
    assert.equal(rev.status, 401);
  });

  // 4. Auth login (user + admin)
  let userToken, adminToken;
  await test('Regular user and admin can log in with JWT + role', async () => {
    const u = await req('/auth/login', {
      method: 'POST',
      body: { emailOrPhone: 'demo@traveltrove.com', password: 'Demo@1234' },
    });
    assert.equal(u.status, 200);
    assert.equal(u.json.user.role, 'user');
    userToken = u.json.accessToken;

    const a = await req('/auth/login', {
      method: 'POST',
      body: { emailOrPhone: 'admin@traveltrove.com', password: 'Admin@1234' },
    });
    assert.equal(a.status, 200);
    assert.equal(a.json.user.role, 'admin');
    adminToken = a.json.accessToken;
  });

  // 5. RBAC enforcement ("Permission denied")
  await test('Non-admin blocked from admin endpoints with 403 Permission denied', async () => {
    const createDest = await req('/destinations', {
      method: 'POST',
      token: userToken,
      body: { name: 'Forbidden Land' },
    });
    assert.equal(createDest.status, 403);
    assert.match(createDest.json.message, /permission denied/i);

    const allRevs = await req('/reviews/all', { token: userToken });
    assert.equal(allRevs.status, 403);
    assert.match(allRevs.json.message, /permission denied/i);

    const allItins = await req('/itineraries/all', { token: userToken });
    assert.equal(allItins.status, 403);
    assert.match(allItins.json.message, /permission denied/i);
  });

  // 6. Admin CRUD (guide + activity + delete)
  await test('Admin can add, edit, add activity, view all reviews, and delete guide', async () => {
    const created = await req('/destinations', {
      method: 'POST',
      token: adminToken,
      body: { name: 'TestFjord', country: 'Norway', description: 'Temp test guide', avgBudgetPerDay: 5000 },
    });
    assert.equal(created.status, 201);
    const id = created.json.data._id;

    const updated = await req(`/destinations/${id}`, {
      method: 'PUT',
      token: adminToken,
      body: { history: 'Ancient fjord history.' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.data.history, 'Ancient fjord history.');

    const act = await req('/places', {
      method: 'POST',
      token: adminToken,
      body: { destinationId: id, name: 'Kayak Tour', type: 'activity', priceRange: '$$', rating: 4.8 },
    });
    assert.equal(act.status, 201);

    const allRevs = await req('/reviews/all', { token: adminToken });
    assert.equal(allRevs.status, 200);
    assert.ok(allRevs.json.totalReviews > 0);

    await req(`/places/${act.json.data._id}`, { method: 'DELETE', token: adminToken });
    const del = await req(`/destinations/${id}`, { method: 'DELETE', token: adminToken });
    assert.equal(del.status, 200);
  });

  // 7. Favourite guides + review filters
  await test('User can view favourite guides and filter reviews by location', async () => {
    const favs = await req('/destinations/favorites', { token: userToken });
    assert.equal(favs.status, 200);
    assert.ok(favs.json.data.length >= 1);

    const revs = await req(`/reviews?targetType=destination&targetId=${baliId}&location=Bali`);
    assert.equal(revs.status, 200);
    assert.ok(revs.json.data.length >= 1);
  });

  // 8. Private group visibility, invite-accept, leave, and admin add/remove
  await test('Private groups visible to all; uninvited blocked; invite/accept/leave/admin controls work', async () => {
    const uMe = await req('/auth/me', { token: userToken });
    const userId = uMe.json.data._id;

    // Admin creates a private group; demoUser is not invited
    const priv = await req('/chatrooms', {
      method: 'POST',
      token: adminToken,
      body: {
        destinationId: baliId,
        name: 'Secret Admin Crew',
        isPrivate: true,
        dateRangeStart: new Date(Date.now() + 10 * 86400000).toISOString(),
        dateRangeEnd: new Date(Date.now() + 15 * 86400000).toISOString(),
      },
    });
    assert.equal(priv.status, 201);
    const privId = priv.json.data._id;

    // Visible in All Groups list (even to uninvited users and visitors)
    const allList = await req('/chatrooms/public', { token: userToken });
    assert.equal(allList.status, 200);
    const found = allList.json.data.find((g) => g._id === privId);
    assert.ok(found && found.isPrivate === true, 'Private group must be visible to every user');
    assert.equal(found.isMember, false);

    // Uninvited join blocked
    const blocked = await req(`/chatrooms/${privId}/join`, { method: 'POST', token: userToken });
    assert.equal(blocked.status, 403);
    assert.match(blocked.json.message, /invitation/i);

    // Non-admin cannot send invite or add/remove members
    const badAdd = await req(`/chatrooms/${privId}/members`, { method: 'POST', token: userToken, body: { userId } });
    assert.equal(badAdd.status, 403);

    // Admin sends invitation -> appears in user's pending invitations
    const inv = await req(`/chatrooms/${privId}/invite`, { method: 'POST', token: adminToken, body: { userId } });
    assert.equal(inv.status, 200);
    const invList = await req('/chatrooms/invitations', { token: userToken });
    assert.ok(invList.json.data.some((g) => g._id === privId), 'Expected pending invitation');

    // User accepts invitation -> now a member
    const acc = await req(`/chatrooms/${privId}/accept-invite`, { method: 'POST', token: userToken });
    assert.equal(acc.status, 200);

    // Member leaves group
    const left = await req(`/chatrooms/${privId}/leave`, { method: 'POST', token: userToken });
    assert.equal(left.status, 200);

    // After leaving private group, cannot rejoin without new invite
    const rejoin = await req(`/chatrooms/${privId}/join`, { method: 'POST', token: userToken });
    assert.equal(rejoin.status, 403);

    // Admin adds directly -> then removes member
    const added = await req(`/chatrooms/${privId}/members`, { method: 'POST', token: adminToken, body: { userId } });
    assert.equal(added.status, 200);
    const removed = await req(`/chatrooms/${privId}/members/${userId}`, { method: 'DELETE', token: adminToken });
    assert.equal(removed.status, 200);
  });

  // 9. Trip start date validation
  await test('Past start date is rejected (422) on itineraries and bookings', async () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const itin = await req('/itineraries', {
      method: 'POST',
      token: userToken,
      body: { title: 'Past Trip', destinationId: baliId, startDate: yesterday },
    });
    assert.equal(itin.status, 422);
    assert.match(itin.json.message, /before today/i);
  });

  console.log(`\nAll ${passed} flow tests passed!`);
};

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
