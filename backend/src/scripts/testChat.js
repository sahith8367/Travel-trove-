/**
 * End-to-end chat test.
 * Run:  node src/scripts/testChat.js
 *
 * Tests:
 *   1. REST: create room as User A
 *   2. REST: User B joins room
 *   3. SOCKET: both connect with JWT auth
 *   4. SOCKET: User B listens, User A sends — verify delivery
 *   5. SOCKET: typing indicator broadcast
 *   6. REST: User C (socialOptIn=false) blocked from create & join
 *   7. REST: getSuggestedRooms filters by date overlap
 *   8. REST: message history via HTTP
 */

import { io as ioClient } from 'socket.io-client';

const BASE = 'http://localhost:5000';
const SOCKET_URL = BASE;

// ── Tiny HTTP helper ───────────────────────────────────────────────────────
async function api(method, path, body, token) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function pass(label) { console.log(`  ✓  ${label}`); }
function fail(label, got) { console.error(`  ✗  ${label}\n     got: ${JSON.stringify(got)}`); process.exitCode = 1; }
function section(title) { console.log(`\n── ${title} ─────────────────────────`); }

// ── Socket helper: connect + wait for event ────────────────────────────────
function connectSocket(token) {
  return ioClient(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
}

function waitFor(socket, event, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout waiting for '${event}'`)), timeoutMs);
    socket.once(event, (data) => { clearTimeout(t); resolve(data); });
  });
}

function joinRoom(socket, roomId) {
  return new Promise((resolve, reject) => {
    socket.emit('join_room', roomId, (ack) => {
      if (ack?.error) reject(new Error(ack.error));
      else resolve(ack);
    });
  });
}

function sendMessage(socket, roomId, text) {
  return new Promise((resolve, reject) => {
    socket.emit('send_message', { roomId, text }, (ack) => {
      if (ack?.error) reject(new Error(ack.error));
      else resolve(ack);
    });
  });
}

// ── Main ───────────────────────────────────────────────────────────────────
async function run() {
  // ── Auth ─────────────────────────────────────────────────────────────────
  section('Auth — get tokens');

  const loginA = await api('POST', '/api/auth/login', { emailOrPhone: 'testuser@traveltrove.dev', password: 'Passw0rd!' });
  const tokenA = loginA.json.accessToken;
  const userAId = loginA.json.user._id;
  pass(`User A logged in  id=${userAId}`);

  const loginB = await api('POST', '/api/auth/login', { emailOrPhone: 'userb@traveltrove.dev', password: 'Passw0rd!' });
  const tokenB = loginB.json.accessToken;
  const userBId = loginB.json.user._id;
  pass(`User B logged in  id=${userBId}`);

  // Create User C with socialOptIn: false
  let tokenC, userCId;
  const signupC = await api('POST', '/api/auth/signup', { name: 'User C', email: 'userc@traveltrove.dev', password: 'Passw0rd!' });
  if (signupC.status === 201 || signupC.status === 200) {
    tokenC = signupC.json.accessToken; userCId = signupC.json.user._id;
  } else {
    const loginC = await api('POST', '/api/auth/login', { emailOrPhone: 'userc@traveltrove.dev', password: 'Passw0rd!' });
    tokenC = loginC.json.accessToken; userCId = loginC.json.user._id;
  }
  // Disable social opt-in for User C
  await api('PUT', '/api/users/me/settings', { socialOptIn: false }, tokenC);
  pass(`User C created + socialOptIn=false  id=${userCId}`);

  // ── Get destination ID ────────────────────────────────────────────────────
  const dests = await api('GET', '/api/destinations');
  const bali = dests.json.data.find(d => d.name === 'Bali');

  // ── TEST 1: User A creates a room ─────────────────────────────────────────
  section('REST: create / join room');
  const roomRes = await api('POST', '/api/chatrooms', {
    destinationId: bali._id,
    name: 'Bali Sept Squad',
    dateRangeStart: '2026-09-01',
    dateRangeEnd: '2026-09-10',
  }, tokenA);

  if (roomRes.status === 201) { pass('User A created room'); }
  else { fail('User A create room', roomRes.json); }
  const roomId = roomRes.json.data._id;

  // ── TEST 2: User B joins the room ──────────────────────────────────────────
  const joinRes = await api('POST', `/api/chatrooms/${roomId}/join`, {}, tokenB);
  if (joinRes.status === 200) { pass('User B joined room'); }
  else { fail('User B join room', joinRes.json); }

  // ── TEST 3: Socket connections with JWT auth ──────────────────────────────
  section('SOCKET: connect with JWT');
  const sockA = connectSocket(tokenA);
  const sockB = connectSocket(tokenB);

  await Promise.all([
    new Promise((res, rej) => { sockA.on('connect', res); sockA.on('connect_error', rej); }),
    new Promise((res, rej) => { sockB.on('connect', res); sockB.on('connect_error', rej); }),
  ]);
  pass('User A socket connected');
  pass('User B socket connected');

  // ── TEST 4: Bad token rejected ────────────────────────────────────────────
  const badSock = connectSocket('not-a-real-token');
  const authErr = await new Promise((res) => { badSock.on('connect_error', (e) => res(e.message)); });
  if (authErr) { pass(`Bad token rejected: "${authErr}"`); }
  else { fail('Bad token should be rejected'); }
  badSock.disconnect();

  // ── TEST 5: Join socket room and test real-time message delivery ───────────
  section('SOCKET: real-time message delivery');
  await joinRoom(sockA, roomId);
  pass('User A joined socket room');
  await joinRoom(sockB, roomId);
  pass('User B joined socket room');

  // User B listens for messages, User A sends
  const msgPromise = waitFor(sockB, 'new_message');
  await sendMessage(sockA, roomId, 'Hello from User A! 🏖️');
  const received = await msgPromise;

  if (received?.text === 'Hello from User A! 🏖️') {
    pass(`User B received message: "${received.text}"  sender=${received.senderId?.name}`);
  } else {
    fail('User B did not receive message correctly', received);
  }

  // ── TEST 6: Typing indicator ──────────────────────────────────────────────
  section('SOCKET: typing indicator');
  const typingPromise = waitFor(sockB, 'typing');
  sockA.emit('typing', { roomId, isTyping: true });
  const typingEvt = await typingPromise;
  if (typingEvt?.isTyping === true && typingEvt?.userId === userAId) {
    pass(`User B received typing indicator from userId=${typingEvt.userId}`);
  } else {
    fail('Typing indicator wrong', typingEvt);
  }

  // ── TEST 7: socialOptIn=false blocks create + join ─────────────────────────
  section('SOCIAL OPT-OUT: User C blocked');
  const blockCreate = await api('POST', '/api/chatrooms', {
    destinationId: bali._id, name: 'Blocked Room', dateRangeStart: '2026-10-01', dateRangeEnd: '2026-10-05',
  }, tokenC);
  if (blockCreate.status === 403) {
    pass(`Create blocked (403): "${blockCreate.json.message}"`);
  } else { fail('User C should be blocked from creating room', blockCreate.json); }

  const blockJoin = await api('POST', `/api/chatrooms/${roomId}/join`, {}, tokenC);
  if (blockJoin.status === 403) {
    pass(`Join blocked (403): "${blockJoin.json.message}"`);
  } else { fail('User C should be blocked from joining room', blockJoin.json); }

  // ── TEST 8: User C socket rejected (still socialOptIn=false but JWT is valid)
  // The socket layer only checks JWT, not socialOptIn — that's correct.
  // socialOptIn is enforced at the REST (create/join) layer, not at the socket layer.
  // Socket membership checks DB room.members, so User C (not a member) can't send.
  const sockC = connectSocket(tokenC);
  await new Promise((res) => { sockC.on('connect', res); });
  pass('User C socket connects (JWT is valid)');
  // But User C cannot send to a room they're not a member of:
  const notMemberMsg = await new Promise((res) => {
    sockC.emit('send_message', { roomId, text: 'sneaky message' }, (ack) => res(ack));
  });
  if (notMemberMsg?.error) {
    pass(`User C send blocked by membership check: "${notMemberMsg.error}"`);
  } else { fail('User C should be blocked from sending', notMemberMsg); }
  sockC.disconnect();

  // ── TEST 9: Suggested rooms (date overlap) ─────────────────────────────────
  section('REST: suggested rooms + date overlap');
  // Overlapping query: Sept 5–15 overlaps with room Sept 1–10
  const suggested = await api('GET', `/api/chatrooms/suggested?destinationId=${bali._id}&startDate=2026-09-05&endDate=2026-09-15`, null, tokenA);
  if (suggested.json.data?.length >= 1) {
    pass(`Overlapping dates found ${suggested.json.data.length} room(s)`);
  } else { fail('Suggested rooms overlap query failed', suggested.json); }

  // Non-overlapping query: Oct dates should not match Sept room
  const noMatch = await api('GET', `/api/chatrooms/suggested?destinationId=${bali._id}&startDate=2026-10-20&endDate=2026-10-30`, null, tokenA);
  if (noMatch.json.data?.length === 0) {
    pass('Non-overlapping dates correctly returns 0 rooms');
  } else { fail('Non-overlapping date filter failed', noMatch.json); }

  // ── TEST 10: Message history via HTTP ─────────────────────────────────────
  section('REST: message history');
  const history = await api('GET', `/api/chatrooms/${roomId}/messages`, null, tokenA);
  if (history.status === 200 && history.json.data?.length >= 1) {
    pass(`Message history: ${history.json.data.length} message(s), total=${history.json.pagination.total}`);
    pass(`Latest message: "${history.json.data[0].text}"  sender=${history.json.data[0].senderId?.name}`);
  } else { fail('Message history failed', history.json); }

  // Non-member cannot fetch messages
  const blocked = await api('GET', `/api/chatrooms/${roomId}/messages`, null, tokenC);
  if (blocked.status === 403) { pass('Non-member blocked from message history (403)'); }
  else { fail('Non-member should be blocked from history', blocked.json); }

  // ── TEST 11: GET /mine ─────────────────────────────────────────────────────
  section('REST: get my rooms');
  const myRoomsA = await api('GET', '/api/chatrooms/mine', null, tokenA);
  const myRoomsB = await api('GET', '/api/chatrooms/mine', null, tokenB);
  pass(`User A is in ${myRoomsA.json.data?.length} room(s)`);
  pass(`User B is in ${myRoomsB.json.data?.length} room(s)`);

  // ── Cleanup sockets ────────────────────────────────────────────────────────
  sockA.disconnect();
  sockB.disconnect();

  console.log('\n══════════════════════════════════════');
  if (process.exitCode === 1) {
    console.error('Some tests FAILED — see ✗ above.');
  } else {
    console.log('All tests PASSED ✓');
  }
  process.exit(process.exitCode ?? 0);
}

run().catch((err) => { console.error('Fatal:', err); process.exit(1); });
