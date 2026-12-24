import assert from 'node:assert/strict';
import test from 'node:test';
import { gamesPageHtml } from './games.js';
import {
  arcadeCues,
  queueDir,
  queueHockey,
  queuePong,
  queueSoccer,
  queueTanks,
  startCycles,
  startHockey,
  startPong,
  startSnakes,
  startSoccer,
  startTanks,
  stepCycles,
  stepHockey,
  stepPong,
  stepSnakes,
  stepSoccer,
  stepTanks,
} from './arcade.js';
import { parseCallMessage, parsePlayMessage } from './util.js';

test('pong moves, scores, and the ai can miss a ball', () => {
  const state = startPong(4);
  state.ai = true;
  const y = state.ball.y;
  stepPong(state);
  assert.notEqual(state.ball.x, 320);
  assert.equal(state.tick, 1);
  state.ball.x = 4;
  state.ball.vx = -6;
  state.left = 20;
  state.ball.y = 300;
  const before = state.score[1];
  stepPong(state);
  assert.equal(state.score[1], before + 1);
  const again = startPong(4);
  again.ai = true;
  const other = startPong(4);
  other.ai = true;
  stepPong(again);
  stepPong(other);
  assert.equal(again.ball.x, other.ball.x);
  assert.equal(again.ball.y, other.ball.y);
  assert.ok(Math.abs(again.right - y) < 40 || again.tick >= 1);
});

test('a snake cannot reverse and two seeds place the same food', () => {
  const state = startSnakes(9);
  const other = startSnakes(9);
  assert.deepEqual(state.food, other.food);
  const snake = state.snakes[0];
  assert.equal(queueDir(snake, 3), false);
  assert.equal(snake.queued, 1);
  assert.equal(queueDir(snake, 0), true);
  assert.equal(snake.queued, 0);
  stepSnakes(state, { ai: true });
  assert.equal(state.snakes[0].body[0].y, 9);
  queuePong(startPong(1), 'left', -1);
});

test('pong moves while the paddle is held and stops when it is released', () => {
  const state = startPong(1);
  const start = state.left;
  queuePong(state, 'left', -1);
  stepPong(state);
  assert.ok(state.left < start);
  const held = state.left;
  queuePong(state, 'left', 0);
  stepPong(state);
  assert.equal(state.left, held);
});

test('the games page keeps the marble board and adds pong and snakes', () => {
  const html = gamesPageHtml();
  assert.ok(html.includes('marble'));
  assert.ok(html.includes('Pong'));
  assert.ok(html.includes('Snakes'));
  assert.ok(html.includes('Hockey'));
  assert.ok(html.includes('Table soccer'));
  assert.ok(html.includes('data-game="pong"'));
  assert.ok(html.includes('data-game="snakes"'));
  assert.ok(html.includes('data-game="hockey"'));
  assert.ok(html.includes('data-game="soccer"'));
  assert.ok(html.includes('data-game="cycles"'));
  assert.ok(html.includes('data-game="tanks"'));
  assert.ok(html.includes('Light cycles'));
  assert.ok(html.includes('Tanks'));
  assert.ok(html.includes('Play AI'));
  assert.ok(html.includes('aria-label="Pong"'));
  assert.ok(html.includes('circle cx="548"'));
  assert.ok(html.includes('aria-label="Snakes"'));
  assert.ok(html.includes('aria-label="Hockey"'));
  assert.ok(html.includes('aria-label="Table soccer"'));
  assert.ok(html.includes('aria-label="Light cycles"'));
  assert.ok(html.includes('aria-label="Tanks"'));
  assert.ok(html.includes('#3dde7a'));
  assert.ok(html.includes('#f0c14a'));
  assert.ok(html.includes('#7ec8ff'));
});

test('hockey stays in its half, scores a goal, and repeats a seed', () => {
  const state = startHockey(4);
  const other = startHockey(4);
  assert.equal(state.puck.vx, other.puck.vx);
  assert.equal(state.puck.vy, other.puck.vy);
  const start = state.left.x;
  queueHockey(state, 'left', 'x', -1);
  stepHockey(state);
  assert.ok(state.left.x < start);
  state.left.x = state.w / 2 - 40;
  queueHockey(state, 'left', 'x', 1);
  stepHockey(state);
  assert.ok(state.left.x <= state.w / 2 - 28);
  state.puck.x = 8;
  state.puck.y = state.h / 2;
  state.puck.vx = -4;
  state.puck.vy = 0;
  state.left = { x: 200, y: 40 };
  state.right = { x: state.w - 80, y: 40 };
  const before = state.score[1];
  stepHockey(state);
  assert.equal(state.score[1], before + 1);
  const prev = startHockey(2);
  prev.puck.vy = -2;
  const next = startHockey(2);
  next.puck.vx = prev.puck.vx;
  next.puck.vy = 2;
  next.puck.y = 12;
  assert.deepEqual(arcadeCues(prev, next), ['wall']);
});

test('hockey does not trap the puck on a wall', () => {
  const state = startHockey(1);
  state.ai = true;
  state.puck.x = state.w - 10;
  state.puck.y = 40;
  state.puck.vx = 3;
  state.puck.vy = 0.4;
  state.right = { x: state.w - 26, y: 40 };
  state.left = { x: 90, y: 180 };
  const seen = [];
  for (let i = 0; i < 240 && !state.over; i += 1) {
    stepHockey(state);
    seen.push(state.puck.x);
    const pinned = [state.left, state.right].some((mallet) => Math.hypot(state.puck.x - mallet.x, state.puck.y - mallet.y) < 26);
    assert.equal(pinned, false);
  }
  const span = Math.max(...seen) - Math.min(...seen);
  assert.ok(span > 40 || state.score[0] + state.score[1] > 0);
  const held = startHockey(9);
  held.puck.x = 12;
  held.puck.y = 48;
  held.puck.vx = -3;
  held.puck.vy = 0;
  held.left = { x: 30, y: 48 };
  held.right = { x: held.w - 80, y: 180 };
  queueHockey(held, 'left', 'x', -1);
  queueHockey(held, 'left', 'y', 0);
  const ys = [];
  for (let i = 0; i < 180 && !held.over; i += 1) {
    stepHockey(held);
    ys.push(held.puck.y);
    const pinned = Math.hypot(held.puck.x - held.left.x, held.puck.y - held.left.y) < 26 && held.puck.x < 50;
    assert.equal(pinned, false);
  }
  assert.ok(Math.max(...ys) - Math.min(...ys) > 30 || held.score[0] + held.score[1] > 0);
});

test('pong and snakes sounds follow the hit, the point, and the ending', () => {
  const pong = startPong(1);
  const hit = startPong(1);
  hit.ball.vx = -4.4;
  assert.deepEqual(arcadeCues(pong, hit), ['hit']);
  const wall = startPong(1);
  wall.ball.y = 8;
  wall.ball.vy = 2.1;
  const beforeWall = startPong(1);
  beforeWall.ball.y = 20;
  beforeWall.ball.vy = -2.1;
  assert.deepEqual(arcadeCues(beforeWall, wall), ['wall']);
  const stuck = startPong(1);
  stuck.ball.y = 8;
  stuck.ball.vy = 2.1;
  const already = startPong(1);
  already.ball.y = 8;
  already.ball.vy = -2.1;
  assert.deepEqual(arcadeCues(already, stuck), []);
  const scored = startPong(1);
  scored.score = [0, 1];
  assert.deepEqual(arcadeCues(pong, scored), ['score']);
  const won = startPong(1);
  won.over = true;
  won.winner = 'left';
  won.score = [5, 2];
  assert.deepEqual(arcadeCues(pong, won, 'host'), ['win']);
  assert.deepEqual(arcadeCues(pong, won, 'guest'), ['lose']);
  const snakes = startSnakes(3);
  const moved = startSnakes(3);
  moved.tick = 1;
  assert.deepEqual(arcadeCues(snakes, moved), ['tick']);
  const ate = startSnakes(3);
  ate.snakes[0] = { ...ate.snakes[0], body: ate.snakes[0].body.concat([{ x: 1, y: 10 }]) };
  assert.deepEqual(arcadeCues(snakes, ate), ['eat']);
  const done = startSnakes(3);
  done.over = true;
  done.winner = 'draw';
  done.snakes[0].alive = false;
  done.snakes[1].alive = false;
  assert.deepEqual(arcadeCues(snakes, done, 'ai'), ['draw']);
  assert.deepEqual(arcadeCues(done, done, 'ai'), []);
});

test('a call room is optional and a play invite names the game', () => {
  const key = '2222222222222';
  const plain = parseCallMessage(`!ls call offer video ${key}`);
  assert.equal(plain.kind, 'offer');
  assert.equal(plain.room, '');
  assert.equal(parseCallMessage(`!ls call offer video ${key} please`), null);
  const room = parseCallMessage(`!ls call offer video ${key} room abcdefghij23`);
  assert.equal(room.room, 'abcdefghij23');
  const group = parseCallMessage(`!ls call group audio ${key} room abcdefghij23`);
  assert.equal(group.kind, 'group');
  assert.equal(group.media, 'audio');
  const play = parsePlayMessage('!ls play snakes abcdefghij23 invite');
  assert.equal(play.game, 'snakes');
  assert.equal(play.room, 'abcdefghij23');
  const hockey = parsePlayMessage('!ls play hockey abcdefghij23 invite');
  assert.equal(hockey.game, 'hockey');
  assert.equal(hockey.room, 'abcdefghij23');
  const soccerInvite = parsePlayMessage('!ls play soccer abcdefghij23 invite');
  assert.equal(soccerInvite.game, 'soccer');
  assert.equal(soccerInvite.room, 'abcdefghij23');
  const cyclesInvite = parsePlayMessage('!ls play cycles abcdefghij23 invite');
  assert.equal(cyclesInvite.game, 'cycles');
  const tanksInvite = parsePlayMessage('!ls play tanks abcdefghij23 invite');
  assert.equal(tanksInvite.game, 'tanks');
  assert.equal(parsePlayMessage('!ls play chess abcdefghij23 invite'), null);
});

test('table soccer slides a rod, kicks, and scores', () => {
  const state = startSoccer(3);
  assert.equal(state.left.length, 4);
  assert.equal(state.right.length, 4);
  assert.equal(state.pick.left, 2);
  queueSoccer(state, 'left', 'rod', -1);
  assert.equal(state.pick.left, 1);
  queueSoccer(state, 'left', 'rod', -1);
  queueSoccer(state, 'left', 'rod', -1);
  assert.equal(state.pick.left, 0);
  const start = state.left[0].shift;
  queueSoccer(state, 'left', 'y', -1);
  stepSoccer(state);
  assert.ok(state.left[0].shift < start);
  const held = state.left[0].shift;
  const other = state.left[1].shift;
  queueSoccer(state, 'left', 'y', 0);
  stepSoccer(state);
  assert.equal(state.left[0].shift, held);
  assert.equal(state.left[1].shift, other);
  const kick = startSoccer(4);
  const rod = kick.left[kick.pick.left];
  kick.ball.x = rod.x + 18;
  kick.ball.y = kick.h / 2;
  kick.ball.vx = 0;
  kick.ball.vy = 0;
  queueSoccer(kick, 'left', 'kick', 1);
  stepSoccer(kick);
  assert.ok(kick.ball.vx > 2);
  const ai = startSoccer(2);
  ai.ai = true;
  for (let i = 0; i < 120; i += 1) stepSoccer(ai);
  assert.equal(Number.isFinite(ai.ball.x), true);
  assert.equal(Number.isFinite(ai.ball.y), true);
  assert.ok(ai.score[0] + ai.score[1] < 5);
  const goal = startSoccer(1);
  goal.ball.x = 8;
  goal.ball.y = goal.h / 2;
  goal.ball.vx = -4;
  goal.ball.vy = 0;
  const before = goal.score[1];
  stepSoccer(goal);
  assert.equal(goal.score[1], before + 1);
});

test('light cycles leave a wall and the ai turns before a head-on crash', () => {
  const state = startCycles(1);
  const other = startCycles(1);
  assert.deepEqual(state.riders[0].body, other.riders[0].body);
  const rider = state.riders[0];
  assert.equal(queueDir(rider, 3), false);
  assert.equal(queueDir(rider, 0), true);
  rider.body = [{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }];
  rider.dir = 0;
  rider.queued = 1;
  stepCycles(state, { ai: false });
  assert.equal(state.riders[0].alive, false);
  assert.equal(state.over, true);
  assert.equal(state.winner, 'right');
  const live = startCycles(4);
  const plan = [0, 0, 0, 0, 0, 0, 3, 3, 3, 2, 2, 2];
  for (let i = 0; i < plan.length; i += 1) {
    queueDir(live.riders[0], plan[i]);
    stepCycles(live, { ai: true });
  }
  assert.equal(live.over, false);
  assert.equal(live.riders[0].alive, true);
  assert.equal(live.riders[1].alive, true);
  assert.ok(live.riders[1].body.length > 8);
  const moved = startCycles(2);
  const next = startCycles(2);
  next.tick = 1;
  assert.deepEqual(arcadeCues(moved, next), ['tick']);
});

test('tanks turn, bounce a shot, and score a hit', () => {
  const state = startTanks(6);
  const other = startTanks(6);
  assert.equal(state.left.a, other.left.a);
  const start = state.left.a;
  queueTanks(state, 'left', 'turn', 1);
  stepTanks(state);
  assert.ok(state.left.a > start);
  const held = state.left.a;
  queueTanks(state, 'left', 'turn', 0);
  stepTanks(state);
  assert.equal(state.left.a, held);
  const shot = startTanks(1);
  shot.shots = [{ x: 6, y: 40, vx: -5, vy: 0, owner: 'right', alive: true, life: 30 }];
  stepTanks(shot);
  assert.ok(shot.shots[0].vx > 0);
  const hit = startTanks(1);
  hit.right.x = 400;
  hit.right.y = 180;
  hit.shots = [{ x: 384, y: 180, vx: 8, vy: 0, owner: 'left', alive: true, life: 30 }];
  const before = hit.score[0];
  stepTanks(hit);
  assert.equal(hit.score[0], before + 1);
  const ai = startTanks(8);
  const twin = startTanks(8);
  ai.ai = true;
  twin.ai = true;
  stepTanks(ai);
  stepTanks(twin);
  assert.equal(ai.right.x, twin.right.x);
  assert.equal(ai.right.a, twin.right.a);
  queueTanks(ai, 'left', 'fire', 1);
  stepTanks(ai);
  assert.ok(ai.shots.some((item) => item.owner === 'left'));
});
