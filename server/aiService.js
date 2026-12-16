import { GoogleGenAI, Type } from '@google/genai';
import { AI_MODEL_NAME, RARITY_BY_ID, RARITY_TIERS } from '../shared/gameConfig.js';

export async function generateAnswerBankWithAI(prompt, language = 'no', apiKey) {
  if (!apiKey) {
    throw new Error('Missing Gemini API key');
  }

  const ai = new GoogleGenAI({ apiKey });
  const tierGuide = RARITY_TIERS.map((t) => `${t.id} (${t.points} pts)`).join(', ');

  const systemInstruction = `You are the question designer for KrilliEOn, a Norwegian/English party trivia game inspired by Krillion.io for Elevorganisasjonen (Norwegian student union).
Given a prompt, generate a rich, accurate, diverse answer bank of 18 to 24 valid answers sorted into 5 rarity tiers: ${tierGuide}.
- Match the language of the prompt (${language === 'en' ? 'English' : 'Norwegian Bokmål'}).
- "plankton": very obvious, top-of-mind answers most students would guess first.
- "schooler": common well-known answers.
- "rare": solid answers that require a bit more thought.
- "deep_cut": clever, niche, or specific answers.
- "one_in_a_krillieon": ultra-rare, obscure yet 100% factually valid answers.
Include common short aliases/abbreviations in the "aliases" array for each answer.`;

  const response = await ai.models.generateContent({
    model: AI_MODEL_NAME,
    contents: `Prompt: "${prompt}"`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
                tier: {
                  type: Type.STRING,
                  enum: RARITY_TIERS.map((t) => t.id),
                },
              },
              required: ['text', 'aliases', 'tier'],
            },
          },
        },
        required: ['answers'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{"answers":[]}');
  return (parsed.answers || [])
    .filter((item) => item?.text && RARITY_BY_ID[item.tier])
    .map((item) => ({
      text: item.text.trim(),
      aliases: Array.isArray(item.aliases)
        ? item.aliases.map((a) => String(a).trim()).filter(Boolean)
        : [],
      tier: item.tier,
    }));
}

export async function judgeAnswerWithAI(prompt, playerAnswer, existingAnswers, apiKey) {
  if (!apiKey) {
    return { isValid: false, tier: 'miss', canonicalText: playerAnswer, reason: 'no_api_key' };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const sampleBank = existingAnswers
      .slice(0, 15)
      .map((a) => `${a.text} (${a.tier})`)
      .join(', ');

    const systemInstruction = `You are a fair, fast live trivia judge for KrilliEOn (supporting both Norwegian Bokmål and English).
Evaluate whether the player's answer factually and genuinely fits the given prompt.
- Reject nonsense, jokes that don't actually satisfy the prompt, or wrong categories.
- Accept valid answers in Norwegian or English (unless the prompt specifically requires a local place/entity, in which case evaluate fairly).
- If valid, assign an appropriate rarity tier based on how obscure or common the answer is for high school students in Oslo/Norway:
  plankton (very obvious), schooler (common), rare (less obvious), deep_cut (niche/clever), one_in_a_krillieon (very rare yet valid).
- Provide a clean canonical spelling in canonicalText.`;

    const response = await ai.models.generateContent({
      model: AI_MODEL_NAME,
      contents: `Prompt: "${prompt}"\nExisting examples: ${sampleBank || 'None'}\nPlayer submitted: "${playerAnswer}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN },
            canonicalText: { type: Type.STRING },
            tier: {
              type: Type.STRING,
              enum: [...RARITY_TIERS.map((t) => t.id), 'miss'],
            },
            reason: { type: Type.STRING },
          },
          required: ['isValid', 'canonicalText', 'tier'],
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    if (!result.isValid || !RARITY_BY_ID[result.tier]) {
      return {
        isValid: false,
        tier: 'miss',
        canonicalText: playerAnswer,
        reason: result.reason || 'invalid',
      };
    }

    return {
      isValid: true,
      tier: result.tier,
      canonicalText: (result.canonicalText || playerAnswer).trim(),
      reason: result.reason || 'ai_validated',
    };
  } catch {
    return { isValid: false, tier: 'miss', canonicalText: playerAnswer, reason: 'ai_error' };
  }
}
