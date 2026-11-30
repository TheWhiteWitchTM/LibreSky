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
  { id: 'soccer', name: 'Table soccer', blurb: 'Left and right pick a line. Up and down slide it. First to five.' },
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

const SOCCER_PLAYER = 11;
const SOCCER_BALL = 7;

function soccerRod(x, count, gap) {
  return { x, count, gap, shift: PONG_H / 2 };
}

export function startSoccer(seed = 1) {
  const state = {
    id: 'soccer',
    w: PONG_W,
    h: PONG_H,
    ball: { x: PONG_W / 2, y: PONG_H / 2, vx: 3.4, vy: 1.2 },
    left: [soccerRod(86, 2, 78), soccerRod(176, 3, 56), soccerRod(266, 2, 86)],
    right: [soccerRod(374, 2, 86), soccerRod(464, 3, 56), soccerRod(554, 2, 78)],
    pick: { left: 1, right: 1 },
    held: { left: 0, right: 0 },
    score: [0, 0],
    over: false,
    winner: '',
    seed: seed >>> 0,
    tick: 0,
    ai: false,
  };
  const spin = nextSeed(state);
  state.ball.vx = 3.4 * ((spin & 2) ? 1 : -1);
  state.ball.vy = 1.2 * ((spin & 1) ? 1 : -1);
  return state;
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
  }
  return state;
}

function slideRod(rod, dir, height) {
  if (!rod || !dir) return;
  rod.shift = clampShift(rod, rod.shift + dir * 6, height);
}

function soccerAi(state) {
  const rods = state.right || [];
  let index = 0;
  let best = Infinity;
  rods.forEach((rod, rodIndex) => {
    const dist = Math.abs(rod.x - state.ball.x);
    if (dist < best) {
      best = dist;
      index = rodIndex;
    }
  });
  state.pick.right = index;
  const rod = rods[index];
  if (!rod) return;
  const players = soccerPlayers(rod);
  let nearest = players[0];
  players.forEach((player) => {
    if (Math.abs(player.y - state.ball.y) < Math.abs(nearest.y - state.ball.y)) nearest = player;
  });
  const wobble = state.tick % 19 === 0 ? 22 : 0;
  const delta = clamp((state.ball.y + wobble) - nearest.y, -6, 6);
  rod.shift = clampShift(rod, rod.shift + delta, state.h);
}

function kickFigure(ball, player, forward) {
  let dx = ball.x - player.x;
  let dy = ball.y - player.y;
  let dist = Math.hypot(dx, dy);
  const min = SOCCER_PLAYER + SOCCER_BALL;
  if (dist >= min) return;
  if (dist < 0.05) {
    dx = forward;
    dy = 0;
    dist = 1;
  }
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = player.x + nx * (min + 0.8);
  ball.y = player.y + ny * (min + 0.8);
  ball.vx = forward * 5.4 + nx * 1.6;
  ball.vy = ny * 3.4;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 9.2) {
    ball.vx = (ball.vx / speed) * 9.2;
    ball.vy = (ball.vy / speed) * 9.2;
  }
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
    state.ball.y = 8;
    state.ball.vy = Math.abs(state.ball.vy) || 1.2;
  } else if (state.ball.y >= state.h - edge) {
    state.ball.y = state.h - 8;
    state.ball.vy = -(Math.abs(state.ball.vy) || 1.2);
  }
  const mouthTop = state.h / 2 - 42;
  const mouthBot = state.h / 2 + 42;
  const inMouth = state.ball.y > mouthTop && state.ball.y < mouthBot;
  if (state.ball.x <= edge) {
    if (inMouth) scoreSoccer(state, 1);
    else {
      state.ball.x = edge + 1;
      state.ball.vx = Math.abs(state.ball.vx) || 1.4;
    }
  } else if (state.ball.x >= state.w - edge) {
    if (inMouth) scoreSoccer(state, 0);
    else {
      state.ball.x = state.w - edge - 1;
      state.ball.vx = -(Math.abs(state.ball.vx) || 1.4);
    }
  }
}

function keepSoccerMoving(state) {
  if (state.over || Math.abs(state.ball.vx) >= 1.3) return;
  const sign = state.ball.vx < 0 || (state.ball.vx === 0 && state.ball.x > state.w / 2) ? -1 : 1;
  state.ball.vx = 1.3 * sign;
}

export function stepSoccer(state) {
  if (!state || state.over) return state;
  slideRod(state.left?.[state.pick?.left || 0], state.held?.left || 0, state.h);
  if (state.ai) soccerAi(state);
  else slideRod(state.right?.[state.pick?.right || 0], state.held?.right || 0, state.h);
  state.ball.x += state.ball.vx;
  state.ball.y += state.ball.vy;
  bounceSoccer(state);
  if (!state.over) {
    (state.left || []).forEach((rod) => soccerPlayers(rod).forEach((player) => kickFigure(state.ball, player, 1)));
    (state.right || []).forEach((rod) => soccerPlayers(rod).forEach((player) => kickFigure(state.ball, player, -1)));
    bounceSoccer(state);
    if (!state.over) keepSoccerMoving(state);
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
      ctx.strokeStyle = index === pick ? '#f0c14a' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = index === pick ? 4 : 2;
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

export function arcadeCues(prev, next, role = 'host') {
  if (!prev || !next || prev.over) return [];
  if (next.over) {
    const mine = role === 'guest' ? 'right' : 'left';
    if (next.winner === 'draw') return ['draw'];
    return [next.winner === mine ? 'win' : 'lose'];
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
  const rod = (x, ys, fill) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="11" fill="${fill}" stroke="#f0c14a" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 640 360" role="img" aria-label="Table soccer"><rect width="640" height="360" fill="#0f6b3a"/><line x1="320" y1="10" x2="320" y2="350" stroke="rgba(255,255,255,0.45)" stroke-width="2"/><circle cx="320" cy="180" r="46" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2"/><rect x="2" y="138" width="12" height="84" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/><rect x="626" y="138" width="12" height="84" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/><line x1="176" y1="14" x2="176" y2="346" stroke="#f0c14a" stroke-width="4"/>${rod(176, [124, 180, 236], '#f4f7fb')}<line x1="464" y1="14" x2="464" y2="346" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>${rod(464, [124, 180, 236], '#3d7dff')}<circle cx="300" cy="168" r="7" fill="#f7f3e8"/></svg>`;
}

function arcadeShot(id) {
  if (id === 'snakes') return snakesShot();
  if (id === 'hockey') return hockeyShot();
  if (id === 'soccer') return soccerShot();
  return pongShot();
}

export function arcadeCardsHtml() {
  return ARCADE.map((game) => `<article class="game-card arcade-card"><div class="arcade-sample" data-game="${game.id}">${arcadeShot(game.id)}</div><div class="game-copy"><h3>${escapeHtml(game.name)}</h3><p>${escapeHtml(game.blurb)}</p><div class="game-actions"><button type="button" class="primary small" data-act="game-ai" data-game="${game.id}">Play AI</button><button type="button" class="game-alt" data-act="game-person" data-game="${game.id}">LibreSky player</button></div></div></article>`).join('');
}

export function arcadeJoinHtml() {
  return '<form class="arcade-join" id="arcade-join"><input id="arcade-code" placeholder="Room code" autocomplete="off" spellcheck="false" maxlength="24" aria-label="Room code"><button type="button" class="primary small" data-act="arcade-join">Join</button></form>';
}
