/**
 * Invite feature integration test.
 *
 * Covers:
 *   (a) User search — partial name match returns Account B, excludes requester
 *   (b) Invite succeeds — Account B appears in the room's member list
 *   (c) Account B sees the room in GET /chatrooms/mine
 *   (d) Inviting an already-added member returns 409
 *   (e) Inviting a socialOptIn=false user returns 403 with "chat disabled" message
 *
 * Run: node src/scripts/test-invite.mjs
 * Requires: backend running on localhost:5000
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const BASE = 'http://localhost:5000/api';
const PASS = (msg) => console.log(`  ✓  ${msg}`);
const FAIL = (msg) => { console.error(`  ✗  ${msg}`); process.exitCode = 1; };

const req = async (method, path, body, token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  return { status: r.status, body: json };
};

// ── Setup — create test accounts directly via /auth/signup ────────────────

const ts = Date.now();
const nameA = `AliceInviter_${ts}`;
const nameB = `BobInvitee_${ts}`;
const nameC = `CarlOptOut_${ts}`;

console.log('Creating test users…');

const signupA = await req('POST', '/auth/signup', { name: nameA, email: `a_${ts}@inv.test`, password: 'Password123!' });
if (!signupA.body.accessToken) { FAIL('Signup A failed: ' + JSON.stringify(signupA.body)); process.exit(1); }
const tokenA = signupA.body.accessToken;
const idA    = signupA.body.user._id;
console.log(`  Account A: ${nameA} (${idA})`);

const signupB = await req('POST', '/auth/signup', { name: nameB, email: `b_${ts}@inv.test`, password: 'Password123!' });
if (!signupB.body.accessToken) { FAIL('Signup B failed'); process.exit(1); }
const tokenB = signupB.body.accessToken;
const idB    = signupB.body.user._id;
console.log(`  Account B: ${nameB} (${idB})`);

const signupC = await req('POST', '/auth/signup', { name: nameC, email: `c_${ts}@inv.test`, password: 'Password123!' });
if (!signupC.body.accessToken) { FAIL('Signup C failed'); process.exit(1); }
const tokenC = signupC.body.accessToken;
const idC    = signupC.body.user._id;
console.log(`  Account C (optOut): ${nameC} (${idC})\n`);

// Disable socialOptIn for Account C via settings endpoint
await req('PUT', '/users/me/settings', { socialOptIn: false }, tokenC);

// ── Account A creates a room ───────────────────────────────────────────────
const destResp = await req('GET', '/destinations?limit=1', null, tokenA);
const destId = destResp.body.data?.[0]?._id;
if (!destId) { FAIL('No destinations in DB — run seed first'); process.exit(1); }

const roomResp = await req('POST', '/chatrooms', {
  destinationId: destId,
  name: `Invite Test Room ${ts}`,
  dateRangeStart: '2026-09-01',
  dateRangeEnd:   '2026-09-07',
}, tokenA);

if (roomResp.status !== 201) { FAIL('Room creation failed: ' + JSON.stringify(roomResp.body)); process.exit(1); }
const roomId = roomResp.body.data._id;
console.log(`Room created: ${roomId}\n`);

// ── TEST (a): User search — partial name match ─────────────────────────────
console.log('=== TEST (a): User search ===');

// Search using only first 4 chars of nameB to test partial match
const partialName = nameB.slice(0, 4);
const searchResp = await req('GET', `/users/search?query=${encodeURIComponent(partialName)}`, null, tokenA);

if (searchResp.status !== 200) {
  FAIL(`Search returned ${searchResp.status}: ${JSON.stringify(searchResp.body)}`);
} else {
  const ids = searchResp.body.data.map((u) => u._id);
  if (ids.includes(idB)) {
    PASS(`Account B found by partial name "${partialName}"`);
  } else {
    FAIL(`Account B not in results. Got: ${JSON.stringify(searchResp.body.data.map(u => u.name))}`);
  }
  if (!ids.includes(idA)) {
    PASS('Requester (Account A) excluded from results');
  } else {
    FAIL('Account A should not appear in their own search results');
  }
  const noPwHash = searchResp.body.data.every((u) => !u.passwordHash);
  if (noPwHash) {
    PASS('No passwordHash in any result');
  } else {
    FAIL('passwordHash leaked in search results!');
  }
}

// ── TEST (b): Invite succeeds ──────────────────────────────────────────────
console.log('\n=== TEST (b): Invite Account B ===');

const inviteResp = await req('POST', `/chatrooms/${roomId}/invite`, { userId: idB }, tokenA);
if (inviteResp.status === 200) {
  PASS(`Invite returned 200: "${inviteResp.body.message}"`);
  const members = inviteResp.body.data.members.map((m) => m.toString());
  if (members.includes(idB)) {
    PASS('Account B is now in room.members');
  } else {
    FAIL('Account B not in room.members after invite');
  }
} else {
  FAIL(`Expected 200, got ${inviteResp.status}: ${JSON.stringify(inviteResp.body)}`);
}

// ── TEST (c): Account B sees room in /mine ─────────────────────────────────
console.log('\n=== TEST (c): Account B sees room in /chatrooms/mine ===');

const myRoomsResp = await req('GET', '/chatrooms/mine', null, tokenB);
if (myRoomsResp.status !== 200) {
  FAIL(`/chatrooms/mine returned ${myRoomsResp.status}`);
} else {
  const found = myRoomsResp.body.data.some((r) => r._id === roomId);
  if (found) {
    PASS('Room appears in Account B\'s room list');
  } else {
    FAIL('Room NOT found in Account B\'s /chatrooms/mine');
  }
}

// ── TEST (d): Duplicate invite returns 409 ────────────────────────────────
console.log('\n=== TEST (d): Duplicate invite rejected (409) ===');

const dupeResp = await req('POST', `/chatrooms/${roomId}/invite`, { userId: idB }, tokenA);
if (dupeResp.status === 409) {
  PASS(`409 returned: "${dupeResp.body.message}"`);
} else {
  FAIL(`Expected 409, got ${dupeResp.status}: ${JSON.stringify(dupeResp.body)}`);
}

// ── TEST (e): socialOptIn=false user blocked (403) ─────────────────────────
console.log('\n=== TEST (e): Inviting opt-out user blocked (403) ===');

const optOutResp = await req('POST', `/chatrooms/${roomId}/invite`, { userId: idC }, tokenA);
if (optOutResp.status === 403) {
  PASS(`403 returned: "${optOutResp.body.message}"`);
  if (optOutResp.body.message === 'This user has chat disabled.') {
    PASS('Error message is exactly "This user has chat disabled."');
  } else {
    FAIL(`Wrong message: "${optOutResp.body.message}"`);
  }
} else {
  FAIL(`Expected 403, got ${optOutResp.status}: ${JSON.stringify(optOutResp.body)}`);
}

// ── Cleanup ────────────────────────────────────────────────────────────────
// Delete test users and room directly via Mongoose
await mongoose.connect(process.env.MONGO_URI);
const User     = mongoose.model('User',     new mongoose.Schema({}, { strict: false }));
const ChatRoom = mongoose.model('ChatRoom', new mongoose.Schema({}, { strict: false }));
await Promise.all([
  User.deleteMany({ _id: { $in: [idA, idB, idC] } }),
  ChatRoom.deleteOne({ _id: roomId }),
]);
await mongoose.disconnect();
console.log('\nTest users and room cleaned up.\nDone.');
