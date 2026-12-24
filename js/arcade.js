import { escapeHtml } from './util.js';

const PONG_W = 640;
const PONG_H = 360;
const PAD_H = 64;
const PAD_W = 10;
const PAD_X = 24;
const DIRS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export const ARCADE = [
  { id: 'pong', name: 'Pong', blurb: 'First to five. The paddle only moves so fast, so the ball can get past.' },
  { id: 'snakes', name: 'Snakes', blurb: 'Two snakes, one piece of food. A wall or another snake ends that snake.' },
  { id: 'hockey', name: 'Hockey', blurb: 'Slide the mallet in your half. First to five goals.' },
  { id: 'soccer', name: 'Table soccer', blurb: 'Your rods reach both halves. Up and down slide the line. Space kicks. First to five.' },
  { id: 'cycles', name: 'Light cycles', blurb: 'Two trails. A wall or a trail ends that ride. The last one moving wins.' },
  { id: 'tanks', name: 'Tanks', blurb: 'Turn and drive. Space fires. Shots bounce off the walls. First to five.' },
];

export function isArcade(id) {
  return ARCADE.some((game) => game.id === id);
}

export function arcadeTitle(id) {
  return ARCADE.find((game) => game.id === id)?.name || 'Game';
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function nextSeed(state) {
  state.seed = (Math.imul(state.seed >>> 0, 1664525) + 1013904223) >>> 0;
  return state.seed;
}

export function startPong(seed = 1) {
  return {
    id: 'pong',
    w: PONG_W,
    h: PONG_H,
    ball: { x: PONG_W / 2, y: PONG_H / 2, vx: 4.4, vy: 2.1 },
    left: PONG_H / 2,
    right: PONG_H / 2,
    score: [0, 0],
    over: false,
    winner: '',
    seed: seed >>> 0,
    tick: 0,
    ai: false,
    held: { left: 0, right: 0 },
  };
}

export function startSnakes(seed = 1) {
  const state = {
    id: 'snakes',
    cols: 21,
    rows: 21,
    w: 21 * 16,
    h: 21 * 16,
    seed: seed >>> 0,
    snakes: [
      { body: [{ x: 4, y: 10 }, { x: 3, y: 10 }, { x: 2, y: 10 }], dir: 1, queued: 1, alive: true },
      { body: [{ x: 16, y: 10 }, { x: 17, y: 10 }, { x: 18, y: 10 }], dir: 3, queued: 3, alive: true },
    ],
    food: { x: 10, y: 5 },
    over: false,
    winner: '',
    tick: 0,
  };
  placeFood(state);
  return state;
}

const MALLET = 18;
const PUCK = 9;
const MALLET_EDGE = MALLET + PUCK + PUCK + 6;

export function startHockey(seed = 1) {
  const state = {
    id: 'hockey',
    w: PONG_W,
    h: PONG_H,
    puck: { x: PONG_W / 2, y: PONG_H / 2, vx: 3.2, vy: 1.5 },
    left: { x: 86, y: PONG_H / 2 },
    right: { x: PONG_W - 86, y: PONG_H / 2 },
    score: [0, 0],
    over: false,
    winner: '',
    seed: seed >>> 0,
    tick: 0,
    ai: false,
    held: { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } },
  };
  const spin = nextSeed(state);
  state.puck.vx = 3.2 * ((spin & 2) ? 1 : -1);
  state.puck.vy = 1.5 * ((spin & 1) ? 1 : -1);
  return state;
}

export function queueHockey(state, side, axis, value) {
  if (!state?.held || (side !== 'left' && side !== 'right')) return state;
  if (axis !== 'x' && axis !== 'y') return state;
  state.held[side][axis] = value < 0 ? -1 : value > 0 ? 1 : 0;
  return state;
}

function boardBox(state) {
  return {
    minX: PUCK + 2,
    maxX: state.w - PUCK - 2,
    minY: PUCK + 2,
    maxY: state.h - PUCK - 2,
  };
}

function insideBoard(x, y, box) {
  return x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;
}

function kickPuck(puck, nx, ny) {
  const speed = Math.max(2.8, Math.min(9, Math.hypot(puck.vx, puck.vy) || 2.8));
  puck.vx = nx * speed;
  puck.vy = ny * speed;
}

function hitMallet(puck, mallet, box) {
  let dx = puck.x - mallet.x;
  let dy = puck.y - mallet.y;
  let dist = Math.hypot(dx, dy);
  const min = MALLET + PUCK;
  if (dist >= min) return;
  if (dist < 0.05) {
    dx = puck.x <= mallet.x ? -1 : 1;
    dy = 0;
    dist = 1;
  }
  let nx = dx / dist;
  let ny = dy / dist;
  const gap = min + 0.5;
  let x = mallet.x + nx * gap;
  let y = mallet.y + ny * gap;
  if (!insideBoard(x, y, box)) {
    const tx = -ny;
    const ty = nx;
    const slide = [{ x: tx, y: ty }, { x: -tx, y: -ty }].find((dir) => insideBoard(mallet.x + dir.x * gap, mallet.y + dir.y * gap, box));
    if (slide) {
      nx = slide.x;
      ny = slide.y;
      x = mallet.x + nx * gap;
      y = mallet.y + ny * gap;
    }
    puck.x = clamp(x, box.minX, box.maxX);
    puck.y = clamp(y, box.minY, box.maxY);
    kickPuck(puck, nx, ny);
    return;
  }
  puck.x = x;
  puck.y = y;
  const dot = puck.vx * nx + puck.vy * ny;
  if (dot < 0) {
    puck.vx -= 2 * dot * nx;
    puck.vy -= 2 * dot * ny;
  }
  puck.vx += nx * 1.1;
  const speed = Math.hypot(puck.vx, puck.vy);
  if (speed > 9) {
    puck.vx = (puck.vx / speed) * 9;
    puck.vy = (puck.vy / speed) * 9;
  }
  releaseAlongWall(puck, box);
}

function releaseAlongWall(puck, box) {
  const nearLeft = puck.x <= box.minX + MALLET + 6;
  const nearRight = puck.x >= box.maxX - MALLET - 6;
  const nearTop = puck.y <= box.minY + MALLET + 6;
  const nearBot = puck.y >= box.maxY - MALLET - 6;
  const intoSide = (nearLeft && puck.vx < 0) || (nearRight && puck.vx > 0);
  const intoEnd = (nearTop && puck.vy < 0) || (nearBot && puck.vy > 0);
  if (!intoSide && !intoEnd) return;
  const slide = 4.4;
  if (intoSide) {
    const sign = puck.vy !== 0 ? Math.sign(puck.vy) : (puck.y < (box.minY + box.maxY) / 2 ? 1 : -1);
    puck.vx = nearLeft ? 2.2 : -2.2;
    puck.vy = sign * slide;
    return;
  }
  const sign = puck.vx !== 0 ? Math.sign(puck.vx) : (puck.x < (box.minX + box.maxX) / 2 ? 1 : -1);
  puck.vy = nearTop ? 2.2 : -2.2;
  puck.vx = sign * slide;
}

function scoreHockey(state, scorer) {
  state.score[scorer] += 1;
  if (state.score[scorer] >= 5) {
    state.over = true;
    state.winner = scorer === 0 ? 'left' : 'right';
    state.puck.vx = 0;
    state.puck.vy = 0;
    return;
  }
  state.puck.x = state.w / 2;
  state.puck.y = state.h / 2;
  state.puck.vx = 3.2 * (scorer === 0 ? 1 : -1);
  state.puck.vy = 1.4 * ((nextSeed(state) & 1) ? 1 : -1);
}

function keepPuckMoving(state) {
  if (state.over) return;
  if (Math.abs(state.puck.vx) < 1.4) {
    const sign = state.puck.vx < 0 || (state.puck.vx === 0 && state.puck.x > state.w / 2) ? -1 : 1;
    state.puck.vx = 1.4 * sign;
  }
  const mark = state.trap || { x: state.puck.x, y: state.puck.y, n: 0 };
  if (Math.abs(state.puck.x - mark.x) < 28 && Math.abs(state.puck.y - mark.y) < 28) mark.n += 1;
  else {
    mark.x = state.puck.x;
    mark.y = state.puck.y;
    mark.n = 0;
  }
  if (mark.n >= 40) {
    const away = state.puck.x < state.w / 2 ? 1 : -1;
    state.puck.vx = away * 4.6;
    state.puck.vy = (state.puck.y < state.h / 2 ? 1 : -1) * 2.4;
    mark.n = 0;
    mark.x = state.puck.x;
    mark.y = state.puck.y;
  }
  state.trap = mark;
}

function bounceHockey(state) {
  if (state.puck.y <= PUCK + 2) {
    state.puck.y = PUCK + 2;
    state.puck.vy = Math.abs(state.puck.vy) || 1.4;
  } else if (state.puck.y >= state.h - PUCK - 2) {
    state.puck.y = state.h - PUCK - 2;
    state.puck.vy = -(Math.abs(state.puck.vy) || 1.4);
  }
  const mouthTop = state.h / 2 - 46;
  const mouthBot = state.h / 2 + 46;
  const inMouth = state.puck.y > mouthTop && state.puck.y < mouthBot;
  if (state.puck.x <= PUCK) {
    if (inMouth) scoreHockey(state, 1);
    else {
      state.puck.x = PUCK + 1;
      state.puck.vx = Math.abs(state.puck.vx) || 1.4;
    }
  } else if (state.puck.x >= state.w - PUCK) {
    if (inMouth) scoreHockey(state, 0);
    else {
      state.puck.x = state.w - PUCK - 1;
      state.puck.vx = -(Math.abs(state.puck.vx) || 1.4);
    }
  }
}

export function stepHockey(state) {
  if (!state || state.over) return state;
  const speed = 6;
  const edge = MALLET_EDGE;
  const mid = state.w / 2;
  const leftHeld = state.held?.left || { x: 0, y: 0 };
  state.left.x = clamp(state.left.x + (leftHeld.x || 0) * speed, edge, mid - 28);
  state.left.y = clamp(state.left.y + (leftHeld.y || 0) * speed, edge, state.h - edge);
  if (state.ai) {
    let aimX = state.puck.x;
    let aimY = state.puck.y;
    if (state.puck.x > state.w - edge - 24) aimX = state.w - edge - 80;
    if (state.puck.y < edge + 16) aimY = state.puck.y + 56;
    if (state.puck.y > state.h - edge - 16) aimY = state.puck.y - 56;
    aimX = clamp(aimX, mid + 28, state.w - edge);
    state.right.x = clamp(state.right.x + clamp(aimX - state.right.x, -speed, speed), mid + 28, state.w - edge);
    state.right.y = clamp(state.right.y + clamp(aimY - state.right.y, -speed, speed), edge, state.h - edge);
  } else {
    const rightHeld = state.held?.right || { x: 0, y: 0 };
    state.right.x = clamp(state.right.x + (rightHeld.x || 0) * speed, mid + 28, state.w - edge);
    state.right.y = clamp(state.right.y + (rightHeld.y || 0) * speed, edge, state.h - edge);
  }
  state.puck.x += state.puck.vx;
  state.puck.y += state.puck.vy;
  bounceHockey(state);
  if (!state.over) {
    const box = boardBox(state);
    hitMallet(state.puck, state.left, box);
    hitMallet(state.puck, state.right, box);
    bounceHockey(state);
    if (!state.over) {
      hitMallet(state.puck, state.left, box);
      hitMallet(state.puck, state.right, box);
      keepPuckMoving(state);
    }
  }
  state.tick += 1;
  return state;
}

export function queuePong(state, side, dir) {
  if (!state || (side !== 'left' && side !== 'right')) return state;
  const value = dir < 0 ? -1 : dir > 0 ? 1 : 0;
  state.held = state.held || { left: 0, right: 0 };
  state.held[side] = value;
  return state;
}

function resetBall(state, direction) {
  state.ball.x = state.w / 2;
  state.ball.y = state.h / 2;
  state.ball.vx = 4.4 * (direction < 0 ? -1 : 1);
  state.ball.vy = 2.1 * ((nextSeed(state) & 1) ? 1 : -1);
}

function hitPaddle(ball, paddleY) {
  return Math.abs(ball.y - paddleY) <= PAD_H / 2 + 6;
}

export function stepPong(state) {
  if (!state || state.over) return state;
  const speed = 7;
  const leftDir = state.held?.left || 0;
  state.left = clamp(state.left + leftDir * speed, PAD_H / 2, state.h - PAD_H / 2);
  if (state.ai) {
    const aim = clamp(state.ball.y - state.right, -4, 4);
    state.right = clamp(state.right + aim, PAD_H / 2, state.h - PAD_H / 2);
  } else {
    const rightDir = state.held?.right || 0;
    state.right = clamp(state.right + rightDir * speed, PAD_H / 2, state.h - PAD_H / 2);
  }
  state.ball.x += state.ball.vx;
  state.ball.y += state.ball.vy;
  if (state.ball.y <= 8 || state.ball.y >= state.h - 8) state.ball.vy *= -1;
  state.ball.y = clamp(state.ball.y, 8, state.h - 8);
  if (state.ball.vx < 0 && state.ball.x <= PAD_X + PAD_W && hitPaddle(state.ball, state.left)) {
    state.ball.x = PAD_X + PAD_W + 1;
    state.ball.vx = Math.min(11, Math.abs(state.ball.vx) + 0.15);
    state.ball.vy += (state.ball.y - state.left) * 0.06;
  }
  if (state.ball.vx > 0 && state.ball.x >= state.w - PAD_X - PAD_W && hitPaddle(state.ball, state.right)) {
    state.ball.x = state.w - PAD_X - PAD_W - 1;
    state.ball.vx = -Math.min(11, Math.abs(state.ball.vx) + 0.15);
    state.ball.vy += (state.ball.y - state.right) * 0.06;
  }
  if (state.ball.x < 0) {
    state.score[1] += 1;
    resetBall(state, 1);
  } else if (state.ball.x > state.w) {
    state.score[0] += 1;
    resetBall(state, -1);
  }
  if (state.score[0] >= 5 || state.score[1] >= 5) {
    state.over = true;
    state.winner = state.score[0] >= state.score[1] ? 'left' : 'right';
  }
  state.tick += 1;
  return state;
}

export function queueDir(snake, dir) {
  const next = Number(dir);
  if (!snake || !Number.isInteger(next) || next < 0 || next > 3) return false;
  if ((snake.dir + 2) % 4 === next) return false;
  snake.queued = next;
  return true;
}

function occupied(state, x, y, ignoreTail) {
  return state.snakes.some((snake) => snake.body.some((part, index) => {
    if (!snake.alive && ignoreTail !== snake) return false;
    if (ignoreTail === snake && index === snake.body.length - 1) return false;
    return part.x === x && part.y === y;
  }));
}

function placeFood(state) {
  const taken = new Set();
  state.snakes.forEach((snake) => snake.body.forEach((part) => taken.add(`${part.x},${part.y}`)));
  for (let i = 0; i < 60; i += 1) {
    const n = nextSeed(state);
    const x = n % state.cols;
    const y = (n >>> 8) % state.rows;
    if (!taken.has(`${x},${y}`)) {
      state.food = { x, y };
      return;
    }
  }
}

export function snakeAi(state, index) {
  const snake = state?.snakes?.[index];
  if (!snake?.alive) return snake?.dir ?? 1;
  const head = snake.body[0];
  let best = snake.dir;
  let bestScore = Infinity;
  for (let dir = 0; dir < 4; dir += 1) {
    if ((snake.dir + 2) % 4 === dir) continue;
    const step = DIRS[dir];
    const x = head.x + step.x;
    const y = head.y + step.y;
    if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) continue;
    if (occupied(state, x, y, snake)) continue;
    const dist = Math.abs(x - state.food.x) + Math.abs(y - state.food.y);
    if (dist < bestScore) {
      bestScore = dist;
      best = dir;
    }
  }
  return best;
}

export function stepSnakes(state, { ai = false } = {}) {
  if (!state || state.over) return state;
  if (ai && state.snakes[1]?.alive) queueDir(state.snakes[1], snakeAi(state, 1));
  const heads = state.snakes.map((snake) => {
    if (!snake.alive) return null;
    snake.dir = snake.queued;
    const step = DIRS[snake.dir] || DIRS[1];
    return { x: snake.body[0].x + step.x, y: snake.body[0].y + step.y };
  });
  state.snakes.forEach((snake, index) => {
    if (!snake.alive) return;
    const head = heads[index];
    const wall = head.x < 0 || head.y < 0 || head.x >= state.cols || head.y >= state.rows;
    const self = snake.body.some((part, partIndex) => partIndex !== snake.body.length - 1 && part.x === head.x && part.y === head.y);
    const other = state.snakes.some((rival, rivalIndex) => {
      if (rivalIndex === index || !rival.alive) return false;
      return rival.body.some((part) => part.x === head.x && part.y === head.y);
    });
    const clash = heads.some((rival, rivalIndex) => rivalIndex !== index && rival && rival.x === head.x && rival.y === head.y);
    if (wall || self || other || clash) {
      snake.alive = false;
      return;
    }
    snake.body.unshift(head);
    if (head.x === state.food.x && head.y === state.food.y) placeFood(state);
    else snake.body.pop();
  });
  const living = state.snakes.filter((snake) => snake.alive);
  if (living.length <= 1) {
    state.over = true;
    if (!living.length) state.winner = 'draw';
    else state.winner = state.snakes[0].alive ? 'left' : 'right';
  }
  state.tick += 1;
  return state;
}

function snakeLength(snake) {
  if (!snake) return 0;
  if (Array.isArray(snake.body)) return snake.body.length;
  return Number(snake.length) || 0;
}

function signFlip(before, after) {
  const left = Number(before);
  const right = Number(after);
  return left && right && Math.sign(left) !== Math.sign(right);
}

function wallBounce(prev, next) {
  const before = Number(prev.ball?.vy);
  const after = Number(next.ball?.vy);
  if (!before || !after || Math.sign(before) === Math.sign(after)) return false;
  const y = Number(next.ball?.y);
  const prevY = Number(prev.ball?.y);
  if (!Number.isFinite(y) || !Number.isFinite(prevY)) return false;
  const top = 8;
  const bottom = (Number(next.h) || Number(prev.h) || PONG_H) - 8;
  if (y <= top && after > 0 && prevY > top) return true;
  if (y >= bottom && after < 0 && prevY < bottom) return true;
  return false;
}

const SOCCER_PLAYER = 9;
const SOCCER_BALL = 7;
const SOCCER_KICK = 34;

function soccerRod(x, count, gap, team) {
  return { x, count, gap, team, shift: PONG_H / 2, kick: 0, cool: 0, struck: false };
}

export function startSoccer(seed = 1) {
  return {
    id: 'soccer',
    w: PONG_W,
    h: PONG_H,
    ball: { x: 300, y: PONG_H / 2, vx: 0, vy: 0 },
    left: [soccerRod(56, 1, 0, 'left'), soccerRod(132, 2, 72, 'left'), soccerRod(276, 4, 46, 'left'), soccerRod(452, 3, 52, 'left')],
    right: [soccerRod(188, 3, 52, 'right'), soccerRod(364, 4, 46, 'right'), soccerRod(508, 2, 72, 'right'), soccerRod(584, 1, 0, 'right')],
    pick: { left: 2, right: 1 },
    held: { left: 0, right: 0 },
    score: [0, 0],
    over: false,
    winner: '',
    seed: seed >>> 0,
    tick: 0,
    ai: false,
  };
}

function soccerSpan(rod) {
  return (rod.count - 1) * rod.gap;
}

function clampShift(rod, shift, height) {
  const half = soccerSpan(rod) / 2;
  const edge = SOCCER_PLAYER + 8;
  return clamp(shift, edge + half, height - edge - half);
}

function soccerPlayers(rod) {
  const span = soccerSpan(rod);
  const start = rod.shift - span / 2;
  const list = [];
  for (let index = 0; index < rod.count; index += 1) list.push({ x: rod.x, y: start + index * rod.gap });
  return list;
}

export function queueSoccer(state, side, kind, value) {
  if (!state || (side !== 'left' && side !== 'right')) return state;
  if (kind === 'rod') {
    const next = (state.pick?.[side] || 0) + (value < 0 ? -1 : value > 0 ? 1 : 0);
    state.pick[side] = clamp(next, 0, (state[side]?.length || 1) - 1);
    return state;
  }
  if (kind === 'y') {
    state.held = state.held || { left: 0, right: 0 };
    state.held[side] = value < 0 ? -1 : value > 0 ? 1 : 0;
    return state;
  }
  if (kind === 'kick') {
    const rod = state[side]?.[state.pick?.[side] || 0];
    if (rod && rod.cool <= 0 && rod.kick <= 0) {
      rod.kick = 8;
      rod.cool = 22;
      rod.struck = false;
    }
  }
  return state;
}

function slideRod(rod, dir, height) {
  if (!rod || !dir) return;
  rod.shift = clampShift(rod, rod.shift + dir * 5.4, height);
}

function capBall(ball, max) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed <= max) return;
  ball.vx = (ball.vx / speed) * max;
  ball.vy = (ball.vy / speed) * max;
}

function soccerAi(state) {
  const rods = state.right || [];
  if (!rods.length || state.tick % 5 !== 0) return;
  let index = state.pick?.right || 0;
  let best = Infinity;
  rods.forEach((rod, rodIndex) => {
    const dist = Math.abs(rod.x - state.ball.x);
    if (dist < best) {
      best = dist;
      index = rodIndex;
    }
  });
  if ((nextSeed(state) % 5) !== 0) state.pick.right = index;
  const rod = rods[state.pick.right] || rods[0];
  const players = soccerPlayers(rod);
  let nearest = players[0];
  players.forEach((player) => {
    if (Math.abs(player.y - state.ball.y) < Math.abs(nearest.y - state.ball.y)) nearest = player;
  });
  const aim = state.ball.y + ((nextSeed(state) % 21) - 10) * 1.4;
  rod.shift = clampShift(rod, rod.shift + clamp(aim - nearest.y, -2.4, 2.4), state.h);
  const forward = -1;
  const close = players.some((player) => {
    const dx = state.ball.x - player.x;
    const dy = state.ball.y - player.y;
    return dx * forward > -SOCCER_PLAYER && Math.hypot(dx, dy) < SOCCER_PLAYER + SOCCER_BALL + 18;
  });
  if (close && rod.cool <= 0 && (nextSeed(state) % 3) !== 0) queueSoccer(state, 'right', 'kick', 1);
}

function spinKick(ball, player, forward) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > SOCCER_PLAYER + SOCCER_BALL + SOCCER_KICK) return false;
  if (dx * forward < -SOCCER_PLAYER) return false;
  const nx = dist < 0.05 ? forward : dx / dist;
  const ny = dist < 0.05 ? 0 : dy / dist;
  ball.vx = forward * 6.6 + nx * 0.8;
  ball.vy += ny * 2.6;
  capBall(ball, 8.4);
  const min = SOCCER_PLAYER + SOCCER_BALL + 1;
  if (dist < min) {
    ball.x = player.x + nx * min;
    ball.y = player.y + ny * min;
  }
  return true;
}

function blockFigure(ball, player) {
  let dx = ball.x - player.x;
  let dy = ball.y - player.y;
  let dist = Math.hypot(dx, dy);
  const min = SOCCER_PLAYER + SOCCER_BALL;
  if (dist >= min) return;
  if (dist < 0.05) {
    dx = 1;
    dy = 0;
    dist = 1;
  }
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = player.x + nx * (min + 0.3);
  ball.y = player.y + ny * (min + 0.3);
  const into = ball.vx * nx + ball.vy * ny;
  if (into < 0) {
    ball.vx -= into * nx * 1.05;
    ball.vy -= into * ny * 1.05;
  }
}

function spinRods(state, rods) {
  (rods || []).forEach((rod) => {
    if (rod.cool > 0) rod.cool -= 1;
    if (rod.kick <= 0) return;
    const forward = rod.team === 'right' ? -1 : 1;
    if (!rod.struck) {
      soccerPlayers(rod).forEach((player) => {
        if (spinKick(state.ball, player, forward)) rod.struck = true;
      });
    }
    rod.kick -= 1;
    if (rod.kick <= 0) rod.struck = false;
  });
}

function scoreSoccer(state, scorer) {
  state.score[scorer] += 1;
  if (state.score[scorer] >= 5) {
    state.over = true;
    state.winner = scorer === 0 ? 'left' : 'right';
    state.ball.vx = 0;
    state.ball.vy = 0;
    return;
  }
  state.ball.x = state.w / 2;
  state.ball.y = state.h / 2;
  state.ball.vx = 3.4 * (scorer === 0 ? 1 : -1);
  state.ball.vy = 1.2 * ((nextSeed(state) & 1) ? 1 : -1);
}

function bounceSoccer(state) {
  const edge = SOCCER_BALL + 2;
  if (state.ball.y <= edge) {
    state.ball.y = edge;
    state.ball.vy = Math.abs(state.ball.vy) * 0.82;
  } else if (state.ball.y >= state.h - edge) {
    state.ball.y = state.h - edge;
    state.ball.vy = -Math.abs(state.ball.vy) * 0.82;
  }
  const mouthTop = state.h / 2 - 42;
  const mouthBot = state.h / 2 + 42;
  const inMouth = state.ball.y > mouthTop && state.ball.y < mouthBot;
  if (state.ball.x <= edge) {
    if (inMouth) scoreSoccer(state, 1);
    else {
      state.ball.x = edge + 1;
      state.ball.vx = Math.abs(state.ball.vx) * 0.82;
    }
  } else if (state.ball.x >= state.w - edge) {
    if (inMouth) scoreSoccer(state, 0);
    else {
      state.ball.x = state.w - edge - 1;
      state.ball.vx = -Math.abs(state.ball.vx) * 0.82;
    }
  }
}

function rubBall(state) {
  state.ball.vx *= 0.992;
  state.ball.vy *= 0.992;
  if (Math.hypot(state.ball.vx, state.ball.vy) < 0.12) {
    state.ball.vx = 0;
    state.ball.vy = 0;
  }
}

export function stepSoccer(state) {
  if (!state || state.over) return state;
  slideRod(state.left?.[state.pick?.left || 0], state.held?.left || 0, state.h);
  if (state.ai) soccerAi(state);
  else slideRod(state.right?.[state.pick?.right || 0], state.held?.right || 0, state.h);
  spinRods(state, state.left);
  spinRods(state, state.right);
  state.ball.x += state.ball.vx;
  state.ball.y += state.ball.vy;
  bounceSoccer(state);
  if (!state.over) {
    (state.left || []).forEach((rod) => soccerPlayers(rod).forEach((player) => blockFigure(state.ball, player)));
    (state.right || []).forEach((rod) => soccerPlayers(rod).forEach((player) => blockFigure(state.ball, player)));
    bounceSoccer(state);
    if (!state.over) rubBall(state);
  }
  state.tick += 1;
  return state;
}

function drawSoccer(state, ctx) {
  ctx.fillStyle = '#0f6b3a';
  ctx.fillRect(0, 0, state.w, state.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < state.w; x += 80) ctx.fillRect(x, 0, 40, state.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(state.w / 2, 10);
  ctx.lineTo(state.w / 2, state.h - 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(state.w / 2, state.h / 2, 46, 0, Math.PI * 2);
  ctx.stroke();
  const top = state.h / 2 - 42;
  ctx.strokeRect(2, top, 12, 84);
  ctx.strokeRect(state.w - 14, top, 12, 84);
  const drawSide = (rods, pick, color) => {
    (rods || []).forEach((rod, index) => {
      const live = index === pick || rod.kick > 0;
      ctx.strokeStyle = live ? '#f0c14a' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = live ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(rod.x, 14);
      ctx.lineTo(rod.x, state.h - 14);
      ctx.stroke();
      ctx.fillStyle = color;
      soccerPlayers(rod).forEach((player) => {
        ctx.beginPath();
        ctx.arc(player.x, player.y, SOCCER_PLAYER, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = index === pick ? '#f0c14a' : 'rgba(0,0,0,0.35)';
        ctx.stroke();
      });
    });
  };
  drawSide(state.left, state.pick?.left || 0, '#f4f7fb');
  drawSide(state.right, state.pick?.right || 0, '#3d7dff');
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, SOCCER_BALL, 0, Math.PI * 2);
  ctx.fill();
}

function cycleBlocked(state, x, y) {
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return true;
  return state.riders.some((rider) => rider.body.some((part) => part.x === x && part.y === y));
}

function cycleRoom(state, x, y) {
  const seen = new Set([`${x},${y}`]);
  const queue = [[x, y]];
  let count = 0;
  while (queue.length && count < 18) {
    const [cx, cy] = queue.shift();
    count += 1;
    for (let dir = 0; dir < 4; dir += 1) {
      const step = DIRS[dir];
      const nx = cx + step.x;
      const ny = cy + step.y;
      const key = `${nx},${ny}`;
      if (seen.has(key) || cycleBlocked(state, nx, ny)) continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  return count;
}

function cycleAi(state, index) {
  const rider = state.riders?.[index];
  if (!rider?.alive) return rider?.dir ?? 1;
  const head = rider.body[0];
  const other = state.riders[1 - index]?.body?.[0];
  let best = rider.dir;
  let bestScore = -1;
  for (let dir = 0; dir < 4; dir += 1) {
    if ((rider.dir + 2) % 4 === dir) continue;
    const step = DIRS[dir];
    const x = head.x + step.x;
    const y = head.y + step.y;
    if (cycleBlocked(state, x, y)) continue;
    let room = cycleRoom(state, x, y);
    if (other) {
      const closing = Math.abs(x - other.x) + Math.abs(y - other.y);
      if (closing < 5) room -= (5 - closing) * 8;
    }
    if (dir === rider.dir) room += 1;
    if (room > bestScore) {
      bestScore = room;
      best = dir;
    }
  }
  return best;
}

export function startCycles(seed = 1) {
  return {
    id: 'cycles',
    cols: 21,
    rows: 21,
    w: 21 * 16,
    h: 21 * 16,
    seed: seed >>> 0,
    riders: [
      { body: [{ x: 4, y: 10 }], dir: 1, queued: 1, alive: true },
      { body: [{ x: 16, y: 10 }], dir: 3, queued: 3, alive: true },
    ],
    over: false,
    winner: '',
    tick: 0,
  };
}

export function stepCycles(state, { ai = false } = {}) {
  if (!state || state.over) return state;
  if (ai && state.riders[1]?.alive) queueDir(state.riders[1], cycleAi(state, 1));
  const heads = state.riders.map((rider) => {
    if (!rider.alive) return null;
    rider.dir = rider.queued;
    const step = DIRS[rider.dir] || DIRS[1];
    return { x: rider.body[0].x + step.x, y: rider.body[0].y + step.y };
  });
  state.riders.forEach((rider, index) => {
    if (!rider.alive) return;
    const head = heads[index];
    const wall = head.x < 0 || head.y < 0 || head.x >= state.cols || head.y >= state.rows;
    const trail = state.riders.some((rival) => rival.body.some((part) => part.x === head.x && part.y === head.y));
    const clash = heads.some((rival, rivalIndex) => rivalIndex !== index && rival && rival.x === head.x && rival.y === head.y);
    if (wall || trail || clash) {
      rider.alive = false;
      return;
    }
    rider.body.unshift(head);
  });
  const living = state.riders.filter((rider) => rider.alive);
  if (living.length <= 1) {
    state.over = true;
    if (!living.length) state.winner = 'draw';
    else state.winner = state.riders[0].alive ? 'left' : 'right';
  }
  state.tick += 1;
  return state;
}

const TANK = 12;
const SHOT_R = 3;

function tankWalls() {
  return [
    { x: 304, y: 0, w: 32, h: 130 },
    { x: 304, y: 230, w: 32, h: 130 },
  ];
}

function circleRect(x, y, r, rect) {
  const cx = clamp(x, rect.x, rect.x + rect.w);
  const cy = clamp(y, rect.y, rect.y + rect.h);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy < r * r;
}

function tankHits(state, x, y, side) {
  if (x < TANK || y < TANK || x > state.w - TANK || y > state.h - TANK) return true;
  if ((state.walls || []).some((wall) => circleRect(x, y, TANK, wall))) return true;
  const other = side === 'left' ? state.right : state.left;
  return Boolean(other) && Math.hypot(other.x - x, other.y - y) < TANK * 2;
}

export function startTanks(seed = 1) {
  return {
    id: 'tanks',
    w: PONG_W,
    h: PONG_H,
    walls: tankWalls(),
    left: { x: 78, y: PONG_H / 2, a: 0 },
    right: { x: PONG_W - 78, y: PONG_H / 2, a: Math.PI },
    shots: [],
    held: { left: { turn: 0, go: 0, fire: 0 }, right: { turn: 0, go: 0, fire: 0 } },
    cool: { left: 0, right: 0 },
    score: [0, 0],
    over: false,
    winner: '',
    seed: seed >>> 0,
    tick: 0,
    ai: false,
  };
}

export function queueTanks(state, side, kind, value) {
  if (!state?.held || (side !== 'left' && side !== 'right')) return state;
  const held = state.held[side];
  if (!held) return state;
  if (kind === 'turn') held.turn = value < 0 ? -1 : value > 0 ? 1 : 0;
  if (kind === 'go') held.go = value > 0 ? 1 : 0;
  if (kind === 'fire' && value) held.fire = 1;
  return state;
}

function driveTank(state, side) {
  const tank = state[side];
  const held = state.held?.[side] || { turn: 0, go: 0, fire: 0 };
  if (held.turn) tank.a += held.turn * 0.075;
  if (held.go) {
    const nx = tank.x + Math.cos(tank.a) * 2.3;
    const ny = tank.y + Math.sin(tank.a) * 2.3;
    if (!tankHits(state, nx, ny, side)) {
      tank.x = nx;
      tank.y = ny;
    }
  }
  if (state.cool[side] > 0) state.cool[side] -= 1;
  if (held.fire && state.cool[side] <= 0 && !(state.shots || []).some((shot) => shot.owner === side && shot.alive)) {
    const nose = TANK + SHOT_R + 3;
    state.shots.push({
      x: tank.x + Math.cos(tank.a) * nose,
      y: tank.y + Math.sin(tank.a) * nose,
      vx: Math.cos(tank.a) * 6.4,
      vy: Math.sin(tank.a) * 6.4,
      owner: side,
      alive: true,
      life: 90,
    });
    state.cool[side] = 22;
  }
  held.fire = 0;
}

function shotHitsWall(state, x, y) {
  if (x < SHOT_R + 1 || y < SHOT_R + 1 || x > state.w - SHOT_R - 1 || y > state.h - SHOT_R - 1) return true;
  return (state.walls || []).some((wall) => circleRect(x, y, SHOT_R, wall));
}

function moveShot(state, shot) {
  const nextX = shot.x + shot.vx;
  if (shotHitsWall(state, nextX, shot.y)) shot.vx *= -1;
  else shot.x = nextX;
  const nextY = shot.y + shot.vy;
  if (shotHitsWall(state, shot.x, nextY)) shot.vy *= -1;
  else shot.y = nextY;
  shot.life -= 1;
  if (shot.life <= 0) shot.alive = false;
}

function scoreTank(state, scorer) {
  state.score[scorer] += 1;
  state.shots = [];
  if (state.score[scorer] >= 5) {
    state.over = true;
    state.winner = scorer === 0 ? 'left' : 'right';
    return;
  }
  state.left.x = 78;
  state.left.y = state.h / 2;
  state.left.a = 0;
  state.right.x = state.w - 78;
  state.right.y = state.h / 2;
  state.right.a = Math.PI;
}

function tanksAi(state) {
  const me = state.right;
  const them = state.left;
  const roll = nextSeed(state);
  let diff = Math.atan2(them.y - me.y, them.x - me.x) - me.a;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const aheadX = me.x + Math.cos(me.a) * 18;
  const aheadY = me.y + Math.sin(me.a) * 18;
  const blocked = tankHits(state, aheadX, aheadY, 'right');
  state.held.right.turn = Math.abs(diff) < 0.08 ? 0 : diff > 0 ? 1 : -1;
  if (blocked) state.held.right.turn = state.held.right.turn || 1;
  state.held.right.go = blocked ? 0 : 1;
  if ((roll % 4) !== 0 && Math.abs(diff) < 0.35 && state.cool.right <= 0) state.held.right.fire = 1;
}

export function stepTanks(state) {
  if (!state || state.over) return state;
  driveTank(state, 'left');
  if (state.ai) tanksAi(state);
  driveTank(state, 'right');
  const shots = (state.shots || []).filter((shot) => shot.alive);
  let scored = false;
  shots.forEach((shot) => {
    if (scored || state.over) return;
    moveShot(state, shot);
    if (!shot.alive) return;
    const target = shot.owner === 'left' ? state.right : state.left;
    if (Math.hypot(shot.x - target.x, shot.y - target.y) <= TANK + SHOT_R) {
      scoreTank(state, shot.owner === 'left' ? 0 : 1);
      scored = true;
    }
  });
  if (!scored && !state.over) state.shots = shots.filter((shot) => shot.alive);
  state.tick += 1;
  return state;
}

function drawCycles(state, ctx) {
  const cell = 16;
  ctx.fillStyle = '#102033';
  ctx.fillRect(0, 0, state.w, state.h);
  const colors = ['#f4f7fb', '#3dde7a'];
  state.riders.forEach((rider, index) => {
    ctx.fillStyle = rider.alive ? colors[index] : '#6d7a88';
    rider.body.forEach((part, partIndex) => {
      const inset = partIndex === 0 && rider.alive ? 1 : 2;
      ctx.fillRect(part.x * cell + inset, part.y * cell + inset, cell - inset * 2, cell - inset * 2);
    });
  });
}

function drawTanks(state, ctx) {
  ctx.fillStyle = '#102033';
  ctx.fillRect(0, 0, state.w, state.h);
  ctx.fillStyle = '#243044';
  (state.walls || []).forEach((wall) => ctx.fillRect(wall.x, wall.y, wall.w, wall.h));
  const paint = (tank, color) => {
    ctx.save();
    ctx.translate(tank.x, tank.y);
    ctx.rotate(tank.a);
    ctx.fillStyle = color;
    ctx.fillRect(-12, -8, 22, 16);
    ctx.fillRect(8, -2.5, 12, 5);
    ctx.restore();
  };
  paint(state.left, '#f4f7fb');
  paint(state.right, '#3dde7a');
  ctx.fillStyle = '#f0c14a';
  (state.shots || []).forEach((shot) => {
    if (!shot.alive) return;
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, SHOT_R, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function arcadeCues(prev, next, role = 'host') {
  if (!prev || !next || prev.over) return [];
  if (next.over) {
    const mine = role === 'guest' ? 'right' : 'left';
    if (next.winner === 'draw') return ['draw'];
    return [next.winner === mine ? 'win' : 'lose'];
  }
  if ((next.id || prev.id) === 'cycles' || next.riders) {
    const died = (prev.riders || []).some((rider, index) => rider?.alive && next.riders?.[index] && !next.riders[index].alive);
    if (died) return ['die'];
    if (prev.tick !== next.tick) return ['tick'];
    return [];
  }
  if ((next.id || prev.id) === 'snakes' || next.snakes) {
    const died = (prev.snakes || []).some((snake, index) => snake?.alive && next.snakes?.[index] && !next.snakes[index].alive);
    const grew = (next.snakes || []).some((snake, index) => snakeLength(snake) > snakeLength(prev.snakes?.[index]));
    if (died) return ['die'];
    if (grew) return ['eat'];
    if (prev.tick !== next.tick) return ['tick'];
    return [];
  }
  const moving = next.puck || next.ball;
  const before = prev.puck || prev.ball;
  const scored = (prev.score?.[0] || 0) !== (next.score?.[0] || 0) || (prev.score?.[1] || 0) !== (next.score?.[1] || 0);
  if (scored) return ['score'];
  if (signFlip(before?.vx, moving?.vx)) return ['hit'];
  if (next.puck || prev.puck) {
    if (signFlip(before?.vy, moving?.vy)) {
      const y = Number(moving?.y);
      const height = Number(next.h) || Number(prev.h) || PONG_H;
      if (y <= 18 || y >= height - 18) return ['wall'];
    }
    return [];
  }
  if (wallBounce(prev, next)) return ['wall'];
  return [];
}

export function drawArcade(state, ctx) {
  if (!ctx || !state) return;
  if (state.id === 'snakes') drawSnakes(state, ctx);
  else if (state.id === 'hockey') drawHockey(state, ctx);
  else if (state.id === 'soccer') drawSoccer(state, ctx);
  else if (state.id === 'cycles') drawCycles(state, ctx);
  else if (state.id === 'tanks') drawTanks(state, ctx);
  else drawPong(state, ctx);
}

function drawHockey(state, ctx) {
  ctx.fillStyle = '#102033';
  ctx.fillRect(0, 0, state.w, state.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(state.w / 2, 12);
  ctx.lineTo(state.w / 2, state.h - 12);
  ctx.stroke();
  ctx.setLineDash([]);
  const top = state.h / 2 - 46;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.strokeRect(2, top, 10, 92);
  ctx.strokeRect(state.w - 12, top, 10, 92);
  ctx.fillStyle = '#f4f7fb';
  ctx.beginPath();
  ctx.arc(state.left.x, state.left.y, MALLET, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3dde7a';
  ctx.beginPath();
  ctx.arc(state.right.x, state.right.y, MALLET, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.arc(state.puck.x, state.puck.y, PUCK, 0, Math.PI * 2);
  ctx.fill();
}

function drawPong(state, ctx) {
  ctx.fillStyle = '#102033';
  ctx.fillRect(0, 0, state.w, state.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(state.w / 2, 12);
  ctx.lineTo(state.w / 2, state.h - 12);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(PAD_X, state.left - PAD_H / 2, PAD_W, PAD_H);
  ctx.fillRect(state.w - PAD_X - PAD_W, state.right - PAD_H / 2, PAD_W, PAD_H);
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnakes(state, ctx) {
  const cell = 16;
  ctx.fillStyle = '#102033';
  ctx.fillRect(0, 0, state.w, state.h);
  ctx.fillStyle = '#f0c14a';
  ctx.fillRect(state.food.x * cell + 3, state.food.y * cell + 3, cell - 6, cell - 6);
  const colors = ['#f4f7fb', '#3dde7a'];
  state.snakes.forEach((snake, index) => {
    ctx.fillStyle = snake.alive ? colors[index] : '#6d7a88';
    snake.body.forEach((part) => ctx.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2));
  });
}

function pongShot() {
  return '<svg viewBox="0 0 640 360" role="img" aria-label="Pong"><rect width="640" height="360" fill="#102033"/><line x1="320" y1="18" x2="320" y2="342" stroke="rgba(255,255,255,0.35)" stroke-width="2" stroke-dasharray="8 8"/><text x="248" y="72" fill="#f4f7fb" font-size="48" font-family="sans-serif" text-anchor="end">3</text><text x="392" y="72" fill="#f4f7fb" font-size="48" font-family="sans-serif">1</text><rect x="24" y="214" width="10" height="64" rx="2" fill="#f4f7fb"/><rect x="606" y="92" width="10" height="64" rx="2" fill="#f4f7fb"/><circle cx="548" cy="132" r="8" fill="#f4f7fb"/></svg>';
}

function snakesShot() {
  const cell = (x, y, color) => `<rect x="${x * 16 + 1}" y="${y * 16 + 1}" width="14" height="14" rx="2" fill="${color}"/>`;
  const left = [[6, 12], [5, 12], [4, 12], [4, 11], [4, 10], [4, 9], [5, 9], [6, 9]].map(([x, y]) => cell(x, y, '#f4f7fb')).join('');
  const right = [[14, 8], [15, 8], [16, 8], [16, 9], [16, 10], [16, 11], [15, 11], [14, 11], [13, 11]].map(([x, y]) => cell(x, y, '#3dde7a')).join('');
  const food = '<rect x="163" y="83" width="10" height="10" rx="2" fill="#f0c14a"/>';
  return `<svg viewBox="0 0 336 336" role="img" aria-label="Snakes"><rect width="336" height="336" fill="#102033"/>${food}${left}${right}</svg>`;
}

function hockeyShot() {
  return '<svg viewBox="0 0 640 360" role="img" aria-label="Hockey"><rect width="640" height="360" fill="#102033"/><line x1="320" y1="18" x2="320" y2="342" stroke="rgba(255,255,255,0.35)" stroke-width="2" stroke-dasharray="8 8"/><rect x="2" y="134" width="10" height="92" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/><rect x="628" y="134" width="10" height="92" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/><circle cx="110" cy="180" r="18" fill="#f4f7fb"/><circle cx="520" cy="168" r="18" fill="#3dde7a"/><circle cx="360" cy="176" r="9" fill="#7ec8ff"/></svg>';
}

function soccerShot() {
  const rod = (x, ys, fill, hot) => `<line x1="${x}" y1="14" x2="${x}" y2="346" stroke="${hot ? '#f0c14a' : 'rgba(255,255,255,0.35)'}" stroke-width="${hot ? 4 : 2}"/>${ys.map((y) => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="${hot ? '#f0c14a' : 'rgba(0,0,0,0.35)'}" stroke-width="2"/>`).join('')}`;
  return `<svg viewBox="0 0 640 360" role="img" aria-label="Table soccer"><rect width="640" height="360" fill="#0f6b3a"/><line x1="320" y1="10" x2="320" y2="350" stroke="rgba(255,255,255,0.45)" stroke-width="2"/><circle cx="320" cy="180" r="46" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2"/><rect x="2" y="138" width="12" height="84" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/><rect x="626" y="138" width="12" height="84" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/>${rod(56, [180], '#f4f7fb', false)}${rod(188, [124, 180, 236], '#3d7dff', false)}${rod(276, [100, 154, 208, 262], '#f4f7fb', true)}${rod(452, [124, 180, 236], '#f4f7fb', false)}${circleBall()}</svg>`;
}

function circleBall() {
  return '<circle cx="300" cy="180" r="7" fill="#f7f3e8"/>';
}

function cyclesShot() {
  const cell = (x, y, color) => `<rect x="${x * 16 + 1}" y="${y * 16 + 1}" width="14" height="14" rx="2" fill="${color}"/>`;
  const left = [[2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [6, 9], [6, 8], [6, 7]].map(([x, y]) => cell(x, y, '#f4f7fb')).join('');
  const right = [[18, 10], [17, 10], [16, 10], [15, 10], [14, 10], [14, 11], [14, 12], [14, 13]].map(([x, y]) => cell(x, y, '#3dde7a')).join('');
  return `<svg viewBox="0 0 336 336" role="img" aria-label="Light cycles"><rect width="336" height="336" fill="#102033"/>${left}${right}</svg>`;
}

function tanksShot() {
  return '<svg viewBox="0 0 640 360" role="img" aria-label="Tanks"><rect width="640" height="360" fill="#102033"/><rect x="304" y="0" width="32" height="130" fill="#243044"/><rect x="304" y="230" width="32" height="130" fill="#243044"/><g fill="#f4f7fb"><rect x="70" y="172" width="28" height="16" rx="2"/><rect x="96" y="177" width="14" height="6"/></g><g fill="#3dde7a"><rect x="530" y="177" width="14" height="6"/><rect x="542" y="172" width="28" height="16" rx="2"/></g><circle cx="360" cy="180" r="4" fill="#f0c14a"/></svg>';
}

function arcadeShot(id) {
  if (id === 'snakes') return snakesShot();
  if (id === 'hockey') return hockeyShot();
  if (id === 'soccer') return soccerShot();
  if (id === 'cycles') return cyclesShot();
  if (id === 'tanks') return tanksShot();
  return pongShot();
}

export function arcadeCardsHtml() {
  return ARCADE.map((game) => `<article class="game-card arcade-card"><div class="arcade-sample" data-game="${game.id}">${arcadeShot(game.id)}</div><div class="game-copy"><h3>${escapeHtml(game.name)}</h3><p>${escapeHtml(game.blurb)}</p><div class="game-actions"><button type="button" class="primary small" data-act="game-ai" data-game="${game.id}">Play AI</button><button type="button" class="game-alt" data-act="game-person" data-game="${game.id}">LibreSky player</button></div></div></article>`).join('');
}

export function arcadeJoinHtml() {
  return '<form class="arcade-join" id="arcade-join"><input id="arcade-code" placeholder="Room code" autocomplete="off" spellcheck="false" maxlength="24" aria-label="Room code"><button type="button" class="primary small" data-act="arcade-join">Join</button></form>';
}
