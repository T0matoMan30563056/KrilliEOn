import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_ROUND_SECONDS, MAX_ROUND_SECONDS, MIN_ROUND_SECONDS, RARITY_BY_ID } from '../shared/gameConfig.js';
import { getAppRootDir } from './runtimePaths.js';

const DATA_DIR = path.join(getAppRootDir(), 'data');
const QUIZZES_DIR = path.join(DATA_DIR, 'quizzes');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

async function ensureDirs() {
  await fs.mkdir(QUIZZES_DIR, { recursive: true });
}

function sanitizeId(rawId) {
  return String(rawId || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `quiz-${Date.now()}`;
}

export function validateQuizPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Quiz payload must be an object');
  }
  const title = String(payload.title || '').trim();
  if (!title) {
    throw new Error('Quiz title is required');
  }
  const rawQuestions = Array.isArray(payload.questions) ? payload.questions : [];
  if (rawQuestions.length === 0) {
    throw new Error('Quiz must contain at least one question');
  }

  const questions = rawQuestions.map((q, idx) => {
    const prompt = String(q?.prompt || '').trim();
    if (!prompt) {
      throw new Error(`Question ${idx + 1} is missing a prompt`);
    }
    const timeLimitNum = Number(q?.timeLimit) || DEFAULT_ROUND_SECONDS;
    const timeLimit = Math.max(MIN_ROUND_SECONDS, Math.min(MAX_ROUND_SECONDS, timeLimitNum));
    const rawAnswers = Array.isArray(q?.answers) ? q.answers : [];
    const answers = rawAnswers
      .map((a) => ({
        text: String(a?.text || '').trim(),
        aliases: Array.isArray(a?.aliases)
          ? a.aliases.map((al) => String(al || '').trim()).filter(Boolean)
          : [],
        tier: RARITY_BY_ID[a?.tier] ? a.tier : 'plankton',
      }))
      .filter((a) => a.text.length > 0);

    return {
      id: sanitizeId(q?.id || `q${idx + 1}`),
      prompt,
      timeLimit,
      answers,
    };
  });

  const now = new Date().toISOString();
  return {
    id: sanitizeId(payload.id || title),
    title,
    description: String(payload.description || '').trim(),
    language: payload.language === 'en' ? 'en' : 'no',
    createdAt: payload.createdAt || now,
    updatedAt: now,
    questions,
  };
}

export async function listQuizzes() {
  await ensureDirs();
  const files = await fs.readdir(QUIZZES_DIR);
  const quizzes = [];

  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    try {
      const content = await fs.readFile(path.join(QUIZZES_DIR, file), 'utf-8');
      const parsed = JSON.parse(content);
      quizzes.push(parsed);
    } catch {
      // Skip malformed files safely
    }
  }

  return quizzes.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
}

export async function getQuizById(quizId) {
  await ensureDirs();
  const safeId = sanitizeId(quizId);
  const filePath = path.join(QUIZZES_DIR, `${safeId}.json`);
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content);
}

export async function saveQuiz(payload) {
  await ensureDirs();
  const validated = validateQuizPayload(payload);
  const filePath = path.join(QUIZZES_DIR, `${validated.id}.json`);
  await fs.writeFile(filePath, JSON.stringify(validated, null, 2), 'utf-8');
  return validated;
}

export async function deleteQuiz(quizId) {
  await ensureDirs();
  const safeId = sanitizeId(quizId);
  const filePath = path.join(QUIZZES_DIR, `${safeId}.json`);
  await fs.unlink(filePath);
  return { deleted: safeId };
}

export async function readSettings() {
  await ensureDirs();
  try {
    const raw = await fs.readFile(SETTINGS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function saveSettings(partial) {
  await ensureDirs();
  const current = await readSettings();
  const next = {
    ...current,
    ...(typeof partial.geminiApiKey === 'string'
      ? { geminiApiKey: partial.geminiApiKey.trim() }
      : {}),
  };
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export async function getEffectiveGeminiKey() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return { key: process.env.GEMINI_API_KEY.trim(), source: 'env' };
  }
  const settings = await readSettings();
  if (settings.geminiApiKey && settings.geminiApiKey.trim()) {
    return { key: settings.geminiApiKey.trim(), source: 'settings' };
  }
  return { key: '', source: 'none' };
}
