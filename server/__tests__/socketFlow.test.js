import test from 'node:test';
import assert from 'node:assert/strict';
import { io as createClient } from '../../client/node_modules/socket.io-client/build/esm/index.js';
import { createKrillieonServer } from '../index.js';

function waitForEvent(socket, eventName) {
  return new Promise((resolve) => socket.once(eventName, resolve));
}

function emitAck(socket, eventName, payload) {
  return new Promise((resolve) => socket.emit(eventName, payload, resolve));
}

test('full multiplayer room flow: create, join 3 krills, submit, crowd penalty, reveal, podium', async () => {
  const { server, io } = createKrillieonServer(0);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const host = createClient(baseUrl);
  const p1 = createClient(baseUrl);
  const p2 = createClient(baseUrl);
  const p3 = createClient(baseUrl);

  try {
    await Promise.all([
      waitForEvent(host, 'connect'),
      waitForEvent(p1, 'connect'),
      waitForEvent(p2, 'connect'),
      waitForEvent(p3, 'connect'),
    ]);

    // Host creates room from pre-loaded EO Oslo sample quiz
    const created = await emitAck(host, 'host:create_room', { quizId: 'eo-oslo-intro' });
    assert.equal(created.ok, true);
    assert.equal(created.pin.length, 6);

    // Players validate PIN and join
    const pinCheck = await emitAck(p1, 'player:validate_pin', { pin: created.pin });
    assert.equal(pinCheck.ok, true);

    const j1 = await emitAck(p1, 'player:join_room', { pin: created.pin, nickname: 'Kari', colorId: 'eo_coral', accessoryId: 'crown' });
    const j2 = await emitAck(p2, 'player:join_room', { pin: created.pin, nickname: 'Ola', colorId: 'bio_cyan', accessoryId: 'glasses' });
    const j3 = await emitAck(p3, 'player:join_room', { pin: created.pin, nickname: 'Nora', colorId: 'violet_abyss', accessoryId: 'none' });
    assert.equal(j1.ok && j2.ok && j3.ok, true);

    // Host starts game -> Question 1 ("Nevn en videregående skole i Oslo")
    const promptPromise = waitForEvent(host, 'game:prompt');
    host.emit('host:start_game', { pin: created.pin });
    const prompt = await promptPromise;
    assert.equal(prompt.questionIndex, 0);

    // Two players pick "Oslo Handelsgymnasium" (alias OHG / Handelsgym, originally schooler 300m) -> 2/3 > 40% -> crowd-downgraded to plankton 100m
    // One player picks "Persbråten" (alias for Persbråten videregående skole, one_in_a_krillieon 1000m)
    const revealPromise = waitForEvent(host, 'game:reveal');
    const p1RevealPromise = waitForEvent(p1, 'game:player_reveal');

    await emitAck(p1, 'player:submit_answer', { pin: created.pin, answer: 'OHG' });
    await emitAck(p2, 'player:submit_answer', { pin: created.pin, answer: 'Handelsgym' });
    await emitAck(p3, 'player:submit_answer', { pin: created.pin, answer: 'Persbråten' });

    const [hostReveal, p1Reveal] = await Promise.all([revealPromise, p1RevealPromise]);
    assert.equal(hostReveal.results.length, 3);

    const noraRes = hostReveal.results.find((r) => r.nickname === 'Nora');
    assert.equal(noraRes.finalTierId, 'one_in_a_krillieon');
    assert.equal(noraRes.depthMeters, 1000);
    assert.equal(noraRes.isCrowdDowngraded, false);

    assert.equal(p1Reveal.canonicalText, 'Oslo Handelsgymnasium');
    assert.equal(p1Reveal.finalTierId, 'plankton');
    assert.equal(p1Reveal.isCrowdDowngraded, true);
    assert.equal(p1Reveal.depthMeters, 100);

    // Play again resets depths cleanly back to Q1
    const resetPromptPromise = waitForEvent(host, 'game:prompt');
    host.emit('host:play_again', { pin: created.pin });
    const resetPrompt = await resetPromptPromise;
    assert.equal(resetPrompt.questionIndex, 0);
  } finally {
    host.disconnect();
    p1.disconnect();
    p2.disconnect();
    p3.disconnect();
    io.close();
    server.close();
  }
});

test('mobile disconnect/reconnect during prompt still locks in answer and grades accurately', async () => {
  const { server, io } = createKrillieonServer(0);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const host = createClient(baseUrl);
  let phone = createClient(baseUrl);
  const phone2 = createClient(baseUrl);

  try {
    await Promise.all([
      waitForEvent(host, 'connect'),
      waitForEvent(phone, 'connect'),
      waitForEvent(phone2, 'connect'),
    ]);

    const created = await emitAck(host, 'host:create_room', { quizId: 'eo-oslo-intro' });
    const join1 = await emitAck(phone, 'player:join_room', { pin: created.pin, nickname: 'MobilKrill' });
    await emitAck(phone2, 'player:join_room', { pin: created.pin, nickname: 'LaptopKrill' });

    const promptPromise = waitForEvent(host, 'game:prompt');
    host.emit('host:start_game', { pin: created.pin });
    await promptPromise;

    // Simulate mobile browser dropping WebSocket and reconnecting with a brand new socket
    phone.disconnect();
    phone = createClient(baseUrl);
    await waitForEvent(phone, 'connect');

    const lockProgressPromise = waitForEvent(host, 'game:lock_progress');
    const submitAck = await emitAck(phone, 'player:submit_answer', {
      pin: created.pin,
      playerId: join1.player.id,
      answer: 'Katta',
    });

    assert.equal(submitAck.ok, true);
    assert.equal(submitAck.answer, 'Katta');

    const lockProgress = await lockProgressPromise;
    assert.equal(lockProgress.lockedInCount, 1);

    // Host ends round early (phone2 did not submit); phone1's answer MUST NOT be overwritten
    const hostRevealPromise = waitForEvent(host, 'game:reveal');
    const phoneRevealPromise = waitForEvent(phone, 'game:player_reveal');
    host.emit('host:end_prompt', { pin: created.pin });

    const [hostReveal, phoneReveal] = await Promise.all([hostRevealPromise, phoneRevealPromise]);
    const mobilResult = hostReveal.results.find((r) => r.nickname === 'MobilKrill');
    assert.equal(mobilResult.isValid, true);
    assert.equal(mobilResult.canonicalText, 'Oslo katedralskole');
    assert.equal(mobilResult.depthMeters, 100);
    assert.equal(phoneReveal.canonicalText, 'Oslo katedralskole');
    assert.equal(phoneReveal.totalDepth, 100);
  } finally {
    host.disconnect();
    phone.disconnect();
    phone2.disconnect();
    io.close();
    server.close();
  }
});

test('rejects answers not in the answer sheet and returns did-you-mean suggestions', async () => {
  const { server, io } = createKrillieonServer(0);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const host = createClient(baseUrl);
  const p1 = createClient(baseUrl);

  try {
    await Promise.all([waitForEvent(host, 'connect'), waitForEvent(p1, 'connect')]);

    const created = await emitAck(host, 'host:create_room', { quizId: 'eo-oslo-intro' });
    await emitAck(p1, 'player:join_room', { pin: created.pin, nickname: 'Sindre' });

    const promptPromise = waitForEvent(host, 'game:prompt');
    host.emit('host:start_game', { pin: created.pin });
    await promptPromise;

    // Wrong answer not in answer sheet -> rejected, no suggestions, not locked in
    const wrongRes = await emitAck(p1, 'player:submit_answer', { pin: created.pin, answer: 'Hogwarts' });
    assert.equal(wrongRes.ok, false);
    assert.equal(wrongRes.error, 'wrong_answer');
    assert.deepEqual(wrongRes.suggestions, []);

    // Typo -> rejected with "did you mean" suggestion, also available via live suggest event
    const liveSuggest = await emitAck(p1, 'player:suggest_answer', { pin: created.pin, answer: 'Elvebaken' });
    assert.equal(liveSuggest.ok, true);
    assert.equal(liveSuggest.suggestions.includes('Elvebakken'), true);

    const typoRes = await emitAck(p1, 'player:submit_answer', { pin: created.pin, answer: 'Elvebaken' });
    assert.equal(typoRes.ok, false);
    assert.equal(typoRes.error, 'wrong_answer');
    assert.equal(typoRes.suggestions.includes('Elvebakken'), true);

    // Accepting the suggested answer locks in and finishes the round cleanly
    const revealPromise = waitForEvent(p1, 'game:player_reveal');
    const validRes = await emitAck(p1, 'player:submit_answer', { pin: created.pin, answer: typoRes.suggestions[0] });
    assert.equal(validRes.ok, true);
    assert.equal(validRes.answer, 'Elvebakken');

    const reveal = await revealPromise;
    assert.equal(reveal.isValid, true);
    assert.equal(reveal.canonicalText, 'Elvebakken videregående skole');
  } finally {
    host.disconnect();
    p1.disconnect();
    io.close();
    server.close();
  }
});

test('binds to 0.0.0.0, reports network info, and allows LAN origins for HTTP and Socket.IO', async () => {
  const { server, io } = createKrillieonServer(0);
  await new Promise((resolve) => server.listen(0, '0.0.0.0', resolve));
  const { address, port } = server.address();
  assert.equal(address, '0.0.0.0');

  const baseUrl = `http://127.0.0.1:${port}`;
  const lanOrigin = `http://192.168.1.50:${port}`;
  const lanSocket = createClient(baseUrl, {
    extraHeaders: { origin: lanOrigin },
  });

  try {
    const res = await fetch(`${baseUrl}/api/network-info`, {
      headers: { Origin: lanOrigin },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), lanOrigin);

    const info = await res.json();
    assert.equal(info.port, port);
    assert.equal(Array.isArray(info.ips), true);
    assert.equal(typeof info.url, 'string');

    await waitForEvent(lanSocket, 'connect');
    assert.equal(lanSocket.connected, true);
  } finally {
    lanSocket.disconnect();
    io.close();
    server.close();
  }
});

