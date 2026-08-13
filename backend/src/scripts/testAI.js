/**
 * End-to-end AI feature test.
 * Run with the dev server already started:
 *   node src/scripts/testAI.js
 *
 * Tests:
 *   1. generate-itinerary: real Claude API call via tool_use → validates schema
 *   2. chat:               trip-assistant with destination context
 *   3. summarize-reviews:  skips if <3 reviews exist, tests cache hit on second call
 *   4. Rate limiter:       verify 429 after limit exceeded (uses a second test user)
 */

import { config as loadDotenv } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: resolve(__dirname, '../../.env') });

const BASE = 'http://localhost:5000';

async function api(method, path, body, token) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  const res  = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function pass(label)      { console.log(`  ✓  ${label}`); }
function fail(label, got) { console.error(`  ✗  ${label}\n     got: ${JSON.stringify(got)}`); process.exitCode = 1; }
function section(title)   { console.log(`\n── ${title} ─────────────────────────`); }
function inspect(obj)     { console.log(JSON.stringify(obj, null, 2)); }

async function run() {
  // ── Auth ──────────────────────────────────────────────────────────────────
  section('Auth');
  const loginRes = await api('POST', '/api/auth/login', {
    emailOrPhone: 'testuser@traveltrove.dev',
    password: 'Passw0rd!',
  });
  if (loginRes.status !== 200) {
    console.error('Login failed — is seed run and server up?', loginRes.json);
    process.exit(1);
  }
  const token = loginRes.json.accessToken;
  pass(`Logged in  id=${loginRes.json.user._id}`);

  // ── Resolve Bali destination ───────────────────────────────────────────────
  section('Resolve destination');
  const destRes = await api('GET', '/api/destinations?limit=10');
  const bali    = destRes.json.data?.find((d) => d.name === 'Bali') ?? destRes.json.data?.[0];
  if (!bali) { fail('No destinations found — run seed first'); process.exit(1); }
  pass(`Using destination: "${bali.name}"  id=${bali._id}`);

  // ── TEST 1: generate-itinerary ────────────────────────────────────────────
  section('TEST 1: POST /api/ai/generate-itinerary');
  console.log('  (calling Claude with tool_use — may take 5–15 s)');
  const t1Start  = Date.now();
  const itnRes   = await api('POST', '/api/ai/generate-itinerary', {
    destinationId: bali._id,
    days: 3,
    budget: 30000,
    interests: ['food', 'culture'],
  }, token);
  const t1Ms = Date.now() - t1Start;

  if (itnRes.status !== 200) {
    fail(`generate-itinerary returned ${itnRes.status}`, itnRes.json);
    // If API key is missing, print a helpful message and bail.
    if (itnRes.json?.message?.includes('ANTHROPIC_API_KEY')) {
      console.error('\n  ⚠️  Add ANTHROPIC_API_KEY to backend/.env and restart the server.\n');
    }
    process.exit(1);
  }

  const { data, meta } = itnRes.json;
  pass(`Response in ${t1Ms}ms`);

  // Validate top-level shape.
  if (data.destinationName !== bali.name) fail('destinationName mismatch', data.destinationName);
  else pass(`destinationName: "${data.destinationName}"`);

  if (!Array.isArray(data.days)) {
    fail('data.days is not an array', data.days);
    process.exit(1);
  }
  if (data.days.length !== 3) fail(`Expected 3 days, got ${data.days.length}`);
  else pass(`${data.days.length} days returned`);
  pass(`Activity count across all days: ${meta.activityCount}`);

  // Validate schema of each day & activity.
  let schemaOk = true;
  for (const day of data.days) {
    if (typeof day.dayNumber !== 'number') { schemaOk = false; fail(`dayNumber missing on day`, day); }
    if (!Array.isArray(day.activities))   { schemaOk = false; fail(`activities array missing`, day); }
    for (const act of day.activities) {
      if (typeof act.title !== 'string' || !act.title) {
        schemaOk = false;
        fail(`activity missing title`, act);
      }
    }
  }
  if (schemaOk) pass('Schema validation passed — all days/activities match Itinerary model shape');

  console.log('\n  ── Sample output (Day 1):');
  console.log(JSON.stringify(data.days[0], null, 2).split('\n').map((l) => '  ' + l).join('\n'));

  // ── TEST 2: chat-assistant with destination context ────────────────────────
  section('TEST 2: POST /api/ai/chat');
  console.log('  (calling Claude for trip-assistant chat)');
  const chatRes = await api('POST', '/api/ai/chat', {
    message: `What should I pack for ${bali.name} in December? I'm interested in culture and food.`,
    destinationId: bali._id,
    conversationHistory: [],
  }, token);

  if (chatRes.status !== 200) {
    fail(`chat returned ${chatRes.status}`, chatRes.json);
  } else {
    const reply = chatRes.json.data?.reply;
    if (typeof reply !== 'string' || reply.length < 20) {
      fail('Expected a non-empty string reply', reply);
    } else {
      pass(`Chat replied (${reply.length} chars)`);
      console.log('\n  ── Chat response:');
      reply.split('\n').slice(0, 12).forEach((l) => console.log('  ' + l));
      if (reply.split('\n').length > 12) console.log('  ...(truncated)');
    }
  }

  // Test multi-turn: follow-up question with history.
  const followUpRes = await api('POST', '/api/ai/chat', {
    message: 'What about budget tips for eating out there?',
    destinationId: bali._id,
    conversationHistory: [
      { role: 'user',      content: `What should I pack for ${bali.name} in December?` },
      { role: 'assistant', content: chatRes.json.data?.reply ?? '' },
    ],
  }, token);
  if (followUpRes.status === 200 && typeof followUpRes.json.data?.reply === 'string') {
    pass(`Multi-turn follow-up worked (${followUpRes.json.data.reply.length} chars)`);
  } else {
    fail('Multi-turn follow-up failed', followUpRes.json);
  }

  // ── TEST 3: summarize-reviews ──────────────────────────────────────────────
  section('TEST 3: POST /api/ai/summarize-reviews');
  const sumRes1 = await api('POST', '/api/ai/summarize-reviews', {
    targetType: 'destination',
    targetId: bali._id,
  }, token);

  if (sumRes1.status !== 200) {
    fail(`summarize-reviews returned ${sumRes1.status}`, sumRes1.json);
  } else if (sumRes1.json.data === null) {
    pass(`Not enough reviews for ${bali.name} (${sumRes1.json.meta?.reviewCount} reviews) — correctly returned null with message`);
    console.log(`  → ${sumRes1.json.meta?.message}`);
    console.log('  To test summarization: POST a few reviews to /api/reviews for this destination first.');
  } else {
    const sum = sumRes1.json.data;
    pass(`Summary generated  sentiment=${sum.sentiment}  takeaways=${sum.takeaways?.length}`);
    sum.takeaways?.forEach((t, i) => console.log(`  ${i + 1}. ${t}`));
    // Second call should hit the cache.
    const sumRes2 = await api('POST', '/api/ai/summarize-reviews', { targetType: 'destination', targetId: bali._id }, token);
    if (sumRes2.json.meta?.fromCache === true) {
      pass('Cache hit on second call ✓');
    } else {
      fail('Expected cache hit on second call', sumRes2.json.meta);
    }
  }

  // ── TEST 4: Rate limiter (429) ─────────────────────────────────────────────
  section('TEST 4: Rate limiter');
  // Use a throwaway user for this test so we don't exhaust the main test account.
  const rlEmail = `ratelimit_${Date.now()}@test.dev`;
  const rlSignup = await api('POST', '/api/auth/signup', { name: 'RL Test', email: rlEmail, password: 'Passw0rd!' });
  const rlToken  = rlSignup.json.accessToken;
  if (!rlToken) { fail('Could not create rate-limit test user', rlSignup.json); process.exit(1); }
  pass(`Created throwaway user for rate-limit test  email=${rlEmail}`);

  // Mock-hit the rate limit by calling a cheap endpoint 11× (the first 10 should pass,
  // the 11th should 429). We use /chat with an empty valid body so we're testing
  // the middleware, not the AI response — if ANTHROPIC_API_KEY is real, this costs API calls.
  // To avoid that, check the summarize-reviews "not enough reviews" path instead (no AI call).
  let hitCount = 0;
  let got429   = false;
  for (let i = 0; i < 12; i++) {
    const r = await api('POST', '/api/ai/summarize-reviews', {
      targetType: 'destination',
      targetId: bali._id,
    }, rlToken);
    if (r.status === 429) {
      got429 = true;
      pass(`Rate limit hit on request ${i + 1} (429): "${r.json.message?.slice(0, 60)}..."`);
      pass(`retryAfterMinutes: ${r.json.retryAfterMinutes}`);
      break;
    }
    hitCount++;
  }
  if (!got429) fail('Expected a 429 after 10 requests, but never received one');

  // ── Done ──────────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════');
  if (process.exitCode === 1) {
    console.error('Some tests FAILED — see ✗ above.');
  } else {
    console.log('All tests PASSED ✓');
  }
  process.exit(process.exitCode ?? 0);
}

run().catch((err) => { console.error('Fatal:', err.message, err.stack); process.exit(1); });
