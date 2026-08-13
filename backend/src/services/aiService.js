import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config/index.js';

const genAI = new GoogleGenerativeAI(config.geminiApiKey);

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
                required: ['title'],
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
    throw new Error('Gemini returned non-object itinerary args.');
  }
  if (!Array.isArray(args.days) || args.days.length === 0) {
    throw new Error('Gemini returned empty or missing days array.');
  }
  for (const day of args.days) {
    if (typeof day.dayNumber !== 'number') {
      throw new Error('Gemini returned a day without a valid dayNumber.');
    }
    if (!Array.isArray(day.activities)) {
      throw new Error(`Day ${day.dayNumber} is missing an activities array.`);
    }
    for (const act of day.activities) {
      if (!act.title || typeof act.title !== 'string') {
        throw new Error(`Day ${day.dayNumber} has an activity missing a title.`);
      }
    }
  }
};

// ── generateItinerary ──────────────────────────────────────────────────────

export const generateItinerary = async (destinationName, days, budget, interests = []) => {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const budgetStr   = budget ? `₹${budget} total per person` : 'moderate budget';
  const interestStr = interests.length ? interests.join(', ') : 'general sightseeing';

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    tools: [{ functionDeclarations: [ITINERARY_DECLARATION] }],
    toolConfig: {
      functionCallingConfig: {
        mode: 'ANY',
        allowedFunctionNames: ['save_itinerary'],
      },
    },
  });

  const prompt =
    `Create a detailed ${days}-day travel itinerary for ${destinationName}.\n` +
    `Budget: ${budgetStr}\n` +
    `Interests: ${interestStr}\n\n` +
    `Guidelines:\n` +
    `- 4–6 activities per day with realistic timings (morning, afternoon, evening)\n` +
    `- Specific real places in ${destinationName} — actual restaurant names, museums, markets, etc.\n` +
    `- Cost estimates in INR based on typical tourist prices\n` +
    `- Include local food experiences, not just tourist traps\n` +
    `- Notes field should have actionable tips (best time to visit, booking required, etc.)`;

  const result = await model.generateContent(prompt);
  const response = result.response;

  const functionCalls = response.functionCalls();
  if (!functionCalls || functionCalls.length === 0) {
    throw new Error(
      'Gemini did not call the itinerary function. Finish reason: ' +
        response.candidates?.[0]?.finishReason
    );
  }

  const args = functionCalls[0].args;
  validateItineraryStructure(args);
  return args; // { days: [{ dayNumber, activities: [...] }] }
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
    model: 'gemini-1.5-flash',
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
    model: 'gemini-1.5-flash',
    systemInstruction: systemPrompt,
    generationConfig: { maxOutputTokens: 1024 },
  });

  const chat = model.startChat({ history: safeHistory });
  const result = await chat.sendMessage(userMessage);
  return result.response.text();
};
