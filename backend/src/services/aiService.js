import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config/index.js';

const genAI = config.geminiApiKey ? new GoogleGenerativeAI(config.geminiApiKey) : null;

// ── Function declarations ──────────────────────────────────────────────────

const ITINERARY_DECLARATION = {
  name: 'save_itinerary',
  description: 'Save a structured day-by-day travel itinerary.',
  parameters: {
    type: 'object',
    required: ['days'],
    properties: {
      days: {
        type: 'array',
        description: 'Ordered list of days, one object per day.',
        items: {
          type: 'object',
          required: ['dayNumber', 'activities'],
          properties: {
            dayNumber: { type: 'integer', description: 'Day number starting from 1.' },
            activities: {
              type: 'array',
              description: '4–6 activities for this day.',
              items: {
                type: 'object',
                required: ['time', 'title', 'location', 'notes', 'cost'],
                properties: {
                  time:     { type: 'string', description: 'e.g. "09:00 AM"' },
                  title:    { type: 'string', description: 'Short activity name' },
                  location: { type: 'string', description: 'Place name or address' },
                  notes:    { type: 'string', description: 'Tips or context' },
                  cost:     { type: 'number', description: 'Estimated cost in INR' },
                },
              },
            },
          },
        },
      },
    },
  },
};

const SUMMARIZE_DECLARATION = {
  name: 'save_review_summary',
  description: 'Save a structured summary of customer reviews.',
  parameters: {
    type: 'object',
    required: ['takeaways', 'sentiment'],
    properties: {
      takeaways: {
        type: 'array',
        description: '3–4 key takeaways a traveler would want to know.',
        items: { type: 'string' },
      },
      sentiment: {
        type: 'string',
        enum: ['positive', 'mixed', 'negative'],
        description: 'Overall tone of the reviews.',
      },
    },
  },
};

// ── Validation ─────────────────────────────────────────────────────────────

const validateItineraryStructure = (args) => {
  if (!args || typeof args !== 'object') {
    throw new Error('Gemini returned a non-object itinerary payload.');
  }

  if (!Array.isArray(args.days) || args.days.length === 0) {
    throw new Error('Gemini returned an empty or missing days array.');
  }

  for (const day of args.days) {
    if (!day || typeof day !== 'object') {
      throw new Error('Gemini returned a malformed day entry.');
    }

    if (typeof day.dayNumber !== 'number' || day.dayNumber < 1) {
      throw new Error('Gemini returned a day without a valid dayNumber.');
    }

    if (!Array.isArray(day.activities)) {
      throw new Error(`Day ${day.dayNumber} is missing an activities array.`);
    }

    for (const [index, act] of day.activities.entries()) {
      if (!act || typeof act !== 'object') {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is malformed.`);
      }

      if (typeof act.time !== 'string' || act.time.trim().length === 0) {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is missing a valid time.`);
      }
      if (typeof act.title !== 'string' || act.title.trim().length === 0) {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is missing a valid title.`);
      }
      if (typeof act.location !== 'string' || act.location.trim().length === 0) {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is missing a valid location.`);
      }
      if (typeof act.notes !== 'string' || act.notes.trim().length === 0) {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is missing a valid notes field.`);
      }
      if (typeof act.cost !== 'number' || Number.isNaN(act.cost)) {
        throw new Error(`Day ${day.dayNumber} activity ${index + 1} is missing a valid cost.`);
      }
    }
  }
};

const toInterestList = (interests = []) => {
  if (Array.isArray(interests)) {
    return interests.map((value) => String(value).trim()).filter(Boolean);
  }

  if (typeof interests === 'string') {
    return interests
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
  }

  return [];
};

// ── generateItinerary ──────────────────────────────────────────────────────

export const generateItinerary = async (destinationName, days, budget, interests = []) => {
  if (!genAI || !config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const normalizedDays = Number(days);
  if (!Number.isInteger(normalizedDays) || normalizedDays < 1 || normalizedDays > 14) {
    throw new Error('days must be an integer between 1 and 14.');
  }

  const cleanInterests = toInterestList(interests);
  const budgetText = budget !== undefined && budget !== null && budget !== ''
    ? `Total trip budget should stay around ₹${Number(budget)} in total.`
    : 'No total budget cap was provided, so keep costs realistic and flexible.';

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    tools: [{ functionDeclarations: [ITINERARY_DECLARATION] }],
    toolConfig: {
      functionCallingConfig: {
        mode: 'ANY',
        allowedFunctionNames: ['save_itinerary'],
      },
    },
  });

  const prompt = `Create a structured ${normalizedDays}-day travel itinerary for ${destinationName}.\n` +
    `${budgetText}\n` +
    `Interests: ${cleanInterests.length ? cleanInterests.join(', ') : 'general sightseeing, local food, and cultural experiences'}\n\n` +
    'Follow these rules strictly:\n' +
    '- Return a day-by-day itinerary using the save_itinerary function call\n' +
    '- Use real places in the destination when possible\n' +
    '- Include 4 to 6 activities each day with realistic timing\n' +
    '- Each activity must include time, title, location, notes, and cost in INR\n' +
    '- Keep the cost as a number, not a string\n' +
    '- Return all days in order, starting with dayNumber 1\n' +
    '- Include practical notes like best time to visit, booking tips, and local insights';

  const result = await model.generateContent(prompt);
  const response = result.response;

  const functionCalls = typeof response.functionCalls === 'function' ? response.functionCalls() : [];
  const toolCall = functionCalls?.[0] ?? response?.candidates?.[0]?.content?.parts?.find((part) => part.functionCall)?.functionCall;

  if (!toolCall) {
    const rawText = typeof response.text === 'function' ? response.text() : '';
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        validateItineraryStructure(parsed);
        return parsed;
      } catch {
        // Fall through to a clear validation error below.
      }
    }

    throw new Error('Gemini did not return the required itinerary function call.');
  }

  const args = toolCall.args;
  validateItineraryStructure(args);
  return args;
};

// ── summarizeReviews ───────────────────────────────────────────────────────

export const summarizeReviews = async (reviewTexts = []) => {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  if (reviewTexts.length < 3) return null;

  const reviewList = reviewTexts
    .slice(0, 30)
    .map((t, i) => `Review ${i + 1}: ${t}`)
    .join('\n\n');

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    tools: [{ functionDeclarations: [SUMMARIZE_DECLARATION] }],
    toolConfig: {
      functionCallingConfig: {
        mode: 'ANY',
        allowedFunctionNames: ['save_review_summary'],
      },
    },
  });

  const result = await model.generateContent(
    `Analyze these ${reviewTexts.length} reviews and extract 3–4 key takeaways ` +
      `that would most help a traveler decide whether to visit:\n\n${reviewList}`
  );
  const response = result.response;

  const functionCalls = response.functionCalls();
  if (!functionCalls || functionCalls.length === 0) {
    throw new Error('Gemini did not return a structured review summary.');
  }
  return functionCalls[0].args; // { takeaways: string[], sentiment: string }
};

// ── chatAssistant ──────────────────────────────────────────────────────────

export const chatAssistant = async (userMessage, conversationHistory = [], contextData = null) => {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  let systemPrompt =
    'You are a knowledgeable, friendly travel assistant for TravelTrove. ' +
    'Help users plan trips, answer destination questions, suggest activities, ' +
    'give packing advice, and share local tips. ' +
    'Keep responses concise and practical — aim for 2–4 short paragraphs or bullet lists. ' +
    'Prefer specific, actionable advice over generic guidance.';

  if (contextData) {
    const parts = [];
    if (contextData.destinationName) parts.push(`destination: ${contextData.destinationName}`);
    if (contextData.country)         parts.push(`country: ${contextData.country}`);
    if (contextData.tags?.length)    parts.push(`known for: ${contextData.tags.join(', ')}`);
    if (contextData.bestSeasons?.length) parts.push(`best seasons: ${contextData.bestSeasons.join(', ')}`);
    if (contextData.avgBudgetPerDay) parts.push(`typical budget: ₹${contextData.avgBudgetPerDay}/day`);
    if (parts.length) {
      systemPrompt += `\n\nThe user is currently viewing — ${parts.join('; ')}.`;
    }
  }

  // Sanitise history: only accept valid role/content pairs, cap at last 20 turns.
  // Gemini uses 'model' for the assistant role, not 'assistant'.
  const safeHistory = conversationHistory
    .filter((m) => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .slice(-20)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : m.role,
      parts: [{ text: m.content }],
    }));

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    systemInstruction: systemPrompt,
    generationConfig: { maxOutputTokens: 1024 },
  });

  const chat = model.startChat({ history: safeHistory });
  const result = await chat.sendMessage(userMessage);
  return result.response.text();
};
