import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_MODEL_NAME,
} from '../../shared/gameConfig.js';
import {
  applyCrowdPenalty,
  findBestBankMatch,
  findDidYouMeanSuggestions,
  findExactBankMatch,
  gradeRoundSubmissions,
  normalizeText,
} from '../gradingEngine.js';

test('normalizeText trims, lowercases, and preserves Norwegian characters', () => {
  assert.equal(normalizeText('  Søndre   Nordre! '), 'søndre nordre');
  assert.equal(normalizeText('Ås VGS.'), 'ås vgs');
});

test('findBestBankMatch matches exact, alias, and fuzzy typos', () => {
  const bank = [
    { text: 'Oslo katedralskole', aliases: ['Katta'], tier: 'plankton' },
    { text: 'Elvebakken videregående skole', aliases: ['Elvebakken'], tier: 'schooler' },
  ];

  assert.equal(findBestBankMatch('katta', bank)?.entry.text, 'Oslo katedralskole');
  assert.equal(findBestBankMatch('Elvebaken', bank)?.entry.text, 'Elvebakken videregående skole');
  assert.equal(findBestBankMatch('zzzzzzzzzz', bank), null);
});

test('findExactBankMatch and findDidYouMeanSuggestions validate answer sheet and suggest typos', () => {
  const bank = [
    { text: 'Oslo katedralskole', aliases: ['Katta', 'Katedralskolen'], tier: 'plankton' },
    { text: 'Elvebakken videregående skole', aliases: ['Elvebakken'], tier: 'schooler' },
    { text: 'Ullern videregående skole', aliases: ['Ullern'], tier: 'rare' },
    { text: 'Foss videregående skole', aliases: ['Foss'], tier: 'schooler' },
    { text: 'Trygt og godt skolemiljø', aliases: ['Skolemiljø'], tier: 'plankton' },
  ];

  assert.equal(findExactBankMatch('katta', bank)?.entry.text, 'Oslo katedralskole');
  assert.equal(findExactBankMatch('Elvebaken', bank), null);

  assert.deepEqual(findDidYouMeanSuggestions('Elvebaken', bank), ['Elvebakken']);
  assert.deepEqual(findDidYouMeanSuggestions('Skolemiljo', bank), ['Skolemiljø']);
  assert.deepEqual(findDidYouMeanSuggestions('Katedralsk', bank), ['Katedralskolen']);
  assert.deepEqual(findDidYouMeanSuggestions('Mars', bank), []);
  // Short or generic multi-entry substrings must not leak answers
  assert.deepEqual(findDidYouMeanSuggestions('os', bank), []);
  assert.deepEqual(findDidYouMeanSuggestions('videregående skole', bank), []);
});

test('applyCrowdPenalty scales down rarity when multiple players pick same answer', () => {
  // 1 of 10 -> stays deep_cut
  const solo = applyCrowdPenalty('deep_cut', 1, 10);
  assert.equal(solo.finalTier.id, 'deep_cut');
  assert.equal(solo.isCrowdDowngraded, false);

  // 2 of 10 (20%) -> drops 1 tier (deep_cut -> rare)
  const twoOfTen = applyCrowdPenalty('deep_cut', 2, 10);
  assert.equal(twoOfTen.finalTier.id, 'rare');
  assert.equal(twoOfTen.isCrowdDowngraded, true);

  // 5 of 10 (50% > 40%) -> drops all the way to plankton
  const crowd = applyCrowdPenalty('one_in_a_krillieon', 5, 10);
  assert.equal(crowd.finalTier.id, 'plankton');
  assert.equal(crowd.isCrowdDowngraded, true);
});

test('gradeRoundSubmissions grades mixed lobby answers with crowd penalty', async () => {
  const bank = [
    { text: 'Norge', aliases: ['Norway'], tier: 'plankton' },
    { text: 'Andorra', aliases: [], tier: 'one_in_a_krillieon' },
    { text: 'Portugal', aliases: [], tier: 'rare' },
  ];

  const { results } = await gradeRoundSubmissions({
    prompt: 'Nevn et land i Europa',
    answerBank: bank,
    submissions: [
      { playerId: 'p1', answer: 'Andorra' },
      { playerId: 'p2', answer: 'Portugal' },
      { playerId: 'p3', answer: 'portugal' },
      { playerId: 'p4', answer: 'Mars' },
    ],
    totalPlayers: 4,
    apiKey: '',
  });

  const p1 = results.find((r) => r.playerId === 'p1');
  const p2 = results.find((r) => r.playerId === 'p2');
  const p4 = results.find((r) => r.playerId === 'p4');

  assert.equal(p1.finalTier.id, 'one_in_a_krillieon');
  assert.equal(p1.depthMeters, 1000);

  // 2 of 4 (50% > 40%) guessed Portugal -> downgraded to plankton
  assert.equal(p2.finalTier.id, 'plankton');
  assert.equal(p2.isCrowdDowngraded, true);
  assert.equal(p2.depthMeters, 100);

  assert.equal(p4.isValid, false);
  assert.equal(p4.depthMeters, 0);
});

test('AI_MODEL_NAME uses gemini-3.5-flash-lite', () => {
  assert.equal(AI_MODEL_NAME, 'gemini-3.5-flash-lite');
});
