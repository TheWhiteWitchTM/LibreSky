import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyMove,
  boardHtml,
  boardState,
  chooseMove,
  gameLine,
  gamesPageHtml,
  flipped,
  legalMoves,
  loadFen,
  opposite,
  perft,
  replayGame,
  resultOf,
  sampleState,
  startGame,
} from './games.js';
import { parseGameMessage } from './util.js';

function play(id, moves) {
  let state = startGame(id);
  moves.forEach((move) => {
    const next = applyMove(state, move);
    assert.ok(next, `${id} rejected ${move} after ${state.moves.join(' ')}`);
    state = next;
  });
  return state;
}

test('chess counts the opening tree', () => {
  const start = startGame('chess');
  assert.equal(legalMoves(start).length, 20);
  assert.ok(legalMoves(start).includes('e2e3'));
  assert.ok(legalMoves(start).includes('e2e4'));
  const black = applyMove(start, 'e2e4');
  assert.ok(legalMoves(black).includes('e7e6'));
  assert.ok(legalMoves(black).includes('e7e5'));
  assert.equal(perft(start, 1), 20);
  assert.equal(perft(start, 2), 400);
  assert.equal(perft(start, 3), 8902);
});

test('chess mates, castle, en passant, and a pin', () => {
  const mate = play('chess', ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.equal(resultOf(mate).reason, 'checkmate');
  assert.equal(resultOf(mate).winner, 'b');

  const scholar = play('chess', ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7']);
  assert.equal(resultOf(scholar).reason, 'checkmate');
  assert.equal(resultOf(scholar).winner, 'w');

  const ep = play('chess', ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  assert.ok(legalMoves(ep).includes('e5d6'));
  const taken = applyMove(ep, 'e5d6');
  assert.equal(taken.board[name('d5')], '');
  assert.equal(taken.board[name('d6')], 'P');

  const castle = loadFen('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq -');
  assert.ok(legalMoves(castle).includes('e1g1'));
  assert.ok(legalMoves(castle).includes('e1c1'));
  const blackCastle = applyMove(castle, 'a2a3');
  assert.ok(legalMoves(blackCastle).includes('e8g8'));
  assert.ok(legalMoves(blackCastle).includes('e8c8'));
  const castled = applyMove(castle, 'e1g1');
  assert.equal(castled.board[name('g1')], 'K');
  assert.equal(castled.board[name('f1')], 'R');
  assert.equal(castled.castle.includes('K'), false);

  const through = loadFen('5r2/8/8/8/8/8/8/4K2R w K -');
  assert.equal(legalMoves(through).includes('e1g1'), false);

  const pinned = loadFen('4r3/8/8/8/8/8/4N3/4K3 w - -');
  assert.equal(legalMoves(pinned).includes('e2d4'), false);
  assert.equal(legalMoves(pinned).includes('e2c3'), false);

  const promo = loadFen('8/P7/8/8/8/8/8/4K2k w - -');
  assert.ok(legalMoves(promo).includes('a7a8q'));
  assert.equal(applyMove(promo, 'a7a8q').board[name('a8')], 'Q');

  const lateMate = loadFen('6k1/5Q2/6K1/8/8/8/8/8 w - - 99 80');
  const mated = applyMove(lateMate, 'f7g7');
  assert.equal(mated.half, 100);
  assert.equal(resultOf(mated).reason, 'checkmate');
  assert.equal(resultOf(mated).winner, 'w');
  const lateStale = loadFen('7k/5Q2/6K1/8/8/8/8/8 b - - 100 80');
  assert.equal(resultOf(lateStale).reason, 'stalemate');
});

test('kiwipete agrees on the first two plies', () => {
  const kiwi = loadFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
  assert.equal(perft(kiwi, 1), 48);
  assert.equal(perft(kiwi, 2), 2039);
});

test('checkers forces the jump and crowns a man', () => {
  const start = startGame('checkers');
  assert.equal(legalMoves(start).some((move) => move === 'c3-d4'), true);
  const jump = boardState('checkers', [
    ['c3', 'w'],
    ['d4', 'b'],
    ['a3', 'w'],
    ['h8', 'b'],
  ], 'w');
  const moves = legalMoves(jump);
  assert.ok(moves.includes('c3-e5'));
  assert.equal(moves.includes('a3-b4'), false);
  const after = applyMove(jump, 'c3-e5');
  assert.equal(after.board[name('d4')], '');
  assert.equal(after.board[name('e5')], 'w');

  const chain = boardState('checkers', [
    ['d4', 'w'],
    ['e5', 'b'],
    ['e7', 'b'],
    ['c7', 'b'],
  ], 'w');
  assert.deepEqual(legalMoves(chain), ['d4-f6-d8']);
  const crowned = applyMove(chain, 'd4-f6-d8');
  assert.equal(crowned.board[name('d8')], 'W');
  assert.equal(crowned.board[name('c7')], 'b');
  assert.equal(crowned.turn, 'b');

  const king = boardState('checkers', [['d4', 'W'], ['a1', 'b']], 'w');
  assert.ok(legalMoves(king).includes('d4-c3'));
  assert.ok(legalMoves(king).includes('d4-e5'));
  const kingJump = boardState('checkers', [['d4', 'W'], ['e5', 'b'], ['a1', 'b']], 'w');
  assert.ok(legalMoves(kingJump).includes('d4-f6'));
  assert.equal(legalMoves(kingJump).includes('d4-c3'), false);

  const backward = boardState('checkers', [
    ['d4', 'w'],
    ['e3', 'b'],
    ['a3', 'w'],
    ['h8', 'b'],
  ], 'w');
  assert.ok(legalMoves(backward).includes('d4-f2'));
  assert.equal(legalMoves(backward).includes('a3-b4'), false);
  const hopped = applyMove(backward, 'd4-f2');
  assert.equal(hopped.board[name('e3')], '');
  assert.equal(hopped.board[name('f2')], 'w');
  const quiet = boardState('checkers', [['d4', 'w'], ['a1', 'b']], 'w');
  assert.equal(legalMoves(quiet).includes('d4-e3'), false);
  assert.ok(legalMoves(quiet).includes('d4-c5'));
});

test('reversi flips a line and passes', () => {
  const start = startGame('reversi');
  assert.equal(start.turn, 'b');
  assert.ok(legalMoves(start).includes('f5'));
  const next = applyMove(start, 'f5');
  assert.equal(next.board[name('e5')], 'b');
  assert.equal(next.board[name('f5')], 'b');
  const stuck = boardState('reversi', [
    ['a1', 'b'],
    ['h8', 'w'],
  ], 'b');
  assert.equal(resultOf(stuck).over, true);
  assert.equal(resultOf(stuck).draw, true);
});

test('fox and hounds keep their directions', () => {
  const start = startGame('fox');
  assert.equal(start.turn, 'h');
  assert.ok(legalMoves(start).includes('b8-a7'));
  assert.equal(legalMoves(start).some((move) => move.startsWith('e1')), false);
  const foxTurn = applyMove(start, 'b8-a7');
  assert.equal(foxTurn.turn, 'f');
  assert.ok(legalMoves(foxTurn).includes('e1-d2'));
  const back = boardState('fox', [['a2', 'h'], ['b1', 'f']], 'h');
  assert.equal(legalMoves(back).some((move) => move === 'a2-b1'), false);
  const home = boardState('fox', [['b8', 'f'], ['a1', 'h']], 'h');
  assert.equal(resultOf(home).winner, 'f');
  assert.equal(resultOf(home).reason, 'escape');
});

test('breakthrough captures on the diagonal and races', () => {
  const start = startGame('break');
  assert.ok(legalMoves(start).includes('e2e3'));
  assert.equal(legalMoves(start).includes('e2d3'), false);
  const hit = boardState('break', [['e4', 'P'], ['d5', 'p'], ['a1', 'P'], ['h8', 'p']], 'w');
  assert.ok(legalMoves(hit).includes('e4d5'));
  assert.equal(legalMoves(hit).includes('e4e5'), true);
  const won = applyMove(boardState('break', [['e7', 'P'], ['a8', 'p']], 'w'), 'e7e8');
  assert.equal(resultOf(won).winner, 'w');
  assert.equal(resultOf(won).reason, 'goal');
});

test('five in a row starts in the middle and ends on a line', () => {
  const start = startGame('five');
  assert.equal(start.turn, 'b');
  assert.ok(legalMoves(start).includes('d4'));
  assert.equal(legalMoves(start).includes('a1'), false);
  const moves = ['d4', 'e4', 'd5', 'e5', 'd6', 'e6', 'd7', 'e7', 'd8'];
  let state = start;
  moves.forEach((move) => {
    const next = applyMove(state, move);
    assert.ok(next, move);
    state = next;
  });
  assert.equal(resultOf(state).winner, 'b');
  assert.equal(resultOf(state).reason, 'five');
  assert.equal(legalMoves(state).length, 0);
});

test('connect four drops, blocks a full column, and wins on a line', () => {
  const start = startGame('four');
  assert.equal(start.turn, 'b');
  assert.equal(legalMoves(start).length, 7);
  assert.ok(legalMoves(start).includes('d'));
  const one = applyMove(start, 'd');
  assert.equal(one.board[38], 'b');
  const stacked = applyMove(one, 'd');
  assert.equal(stacked.board[38], 'b');
  assert.equal(stacked.board[31], 'w');
  let across = start;
  ['a', 'a', 'b', 'b', 'c', 'c', 'd'].forEach((move) => {
    across = applyMove(across, move);
    assert.ok(across, move);
  });
  assert.equal(resultOf(across).winner, 'b');
  assert.equal(resultOf(across).reason, 'four');
  let columns = start;
  ['a', 'a', 'b', 'b', 'a', 'a', 'b', 'b', 'a', 'a', 'b', 'b'].forEach((move) => {
    const next = applyMove(columns, move);
    assert.ok(next, move);
    assert.equal(resultOf(next).over, false, move);
    columns = next;
  });
  assert.equal(legalMoves(columns).includes('a'), false);
  assert.equal(legalMoves(columns).includes('b'), false);
  assert.ok(legalMoves(columns).includes('c'));
  const html = boardHtml(start, { interactive: true, targets: [38] });
  assert.match(html, /marble-grid four/);
  assert.equal(html.split('data-sq="38"').length - 1, 6);
});

test('mancala sows into the store, captures across, and sweeps the end', () => {
  const start = startGame('mancala');
  assert.equal(start.turn, 's');
  assert.equal(start.board[0], 4);
  assert.equal(start.board[6], 0);
  assert.equal(legalMoves(start).length, 6);
  const extra = applyMove(start, '2');
  assert.equal(extra.turn, 's');
  assert.equal(extra.board[2], 0);
  assert.equal(extra.board[6], 1);
  assert.equal(extra.board[3], 5);
  assert.equal(extra.board[5], 5);
  const capture = startGame('mancala');
  capture.board = [0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0];
  const taken = applyMove(capture, '4');
  assert.equal(taken.board[6], 3);
  assert.equal(taken.board[5], 0);
  assert.equal(taken.board[7], 0);
  assert.equal(taken.turn, 'n');
  const end = startGame('mancala');
  end.board = [0, 0, 0, 0, 0, 1, 10, 2, 0, 0, 0, 0, 0, 3];
  const done = applyMove(end, '5');
  assert.equal(done.board[6], 11);
  assert.equal(done.board[13], 5);
  assert.equal(resultOf(done).winner, 's');
  assert.equal(resultOf(done).reason, 'seeds');
  assert.equal(opposite('mancala', 's'), 'n');
  assert.equal(flipped('mancala', 's'), false);
  assert.equal(flipped('mancala', 'n'), true);
  const html = boardHtml(start, { flip: true, interactive: true, targets: [7] });
  assert.match(html, /marble-grid mancala/);
  assert.match(html, /data-sq="7"/);
  assert.equal(parseGameMessage(gameLine('3k2j4h5g6f7ab', 'mancala', 'invite', 's')).game, 'mancala');
  assert.equal(parseGameMessage(gameLine('3k2j4h5g6f7ab', 'four', 'move', 'd')).data, 'd');
  assert.equal(parseGameMessage(gameLine('3k2j4h5g6f7ab', 'five', 'move', 'd4')).game, 'five');
});

test('lines of action jumps its own pieces, stops at an enemy, and connects', () => {
  const start = startGame('lines');
  assert.equal(start.turn, 'b');
  assert.equal(start.board.filter((piece) => piece === 'b').length, 12);
  assert.equal(start.board.filter((piece) => piece === 'w').length, 12);
  assert.equal(resultOf(start).over, false);
  assert.ok(legalMoves(start).includes('b8b6'));
  const whiteTurn = startGame('lines');
  whiteTurn.turn = 'w';
  assert.ok(legalMoves(whiteTurn).includes('a2a8'));
  const hopped = applyMove(whiteTurn, 'a2a8');
  assert.equal(hopped.board[name('a8')], 'w');
  assert.equal(hopped.board[name('a7')], 'w');
  assert.equal(hopped.board[name('a2')], '');
  const black = applyMove(start, 'b8b6');
  assert.equal(black.board[name('b6')], 'b');
  assert.equal(black.board[name('b8')], '');
  assert.equal(black.turn, 'w');
  const reply = applyMove(black, 'a7c7');
  assert.equal(reply.board[name('c7')], 'w');
  assert.equal(reply.turn, 'b');
  const blocked = startGame('lines');
  blocked.board = Array(64).fill('');
  blocked.board[name('d4')] = 'b';
  blocked.board[name('d5')] = 'w';
  blocked.turn = 'b';
  assert.equal(legalMoves(blocked).includes('d4d6'), false);
  assert.ok(legalMoves(blocked).includes('d4d2'));
  const taken = applyMove(blocked, 'd4d6');
  assert.equal(taken, null);
  const capture = startGame('lines');
  capture.board = Array(64).fill('');
  capture.board[name('d4')] = 'b';
  capture.board[name('d6')] = 'w';
  capture.turn = 'b';
  const wonSquare = applyMove(capture, 'd4d6');
  assert.equal(wonSquare.board[name('d6')], 'b');
  assert.equal(wonSquare.board[name('d4')], '');
  assert.equal(resultOf(wonSquare).winner, 'b');
  assert.equal(resultOf(wonSquare).reason, 'joined');
  const connected = startGame('lines');
  connected.board = Array(64).fill('');
  connected.board[name('d4')] = 'b';
  connected.board[name('d5')] = 'b';
  connected.board[name('e5')] = 'b';
  connected.board[name('a1')] = 'w';
  connected.board[name('h8')] = 'w';
  connected.turn = 'w';
  connected.moves = ['d1d4'];
  connected.sans = connected.moves.slice();
  assert.equal(resultOf(connected).winner, 'b');
  assert.equal(resultOf(connected).reason, 'joined');
  assert.equal(opposite('lines', 'b'), 'w');
  assert.equal(flipped('lines', 'b'), false);
  assert.equal(flipped('lines', 'w'), true);
  const html = boardHtml(start, { quiet: true });
  assert.match(html, /marble-frame/);
  assert.equal(parseGameMessage(gameLine('3k2j4h5g6f7ab', 'lines', 'move', 'b8b6')).data, 'b8b6');
});

test('each simple AI returns a legal move', () => {
  ['chess', 'checkers', 'reversi', 'fox', 'break', 'five', 'four', 'mancala', 'lines'].forEach((id) => {
    const state = startGame(id);
    const move = chooseMove(state);
    assert.ok(legalMoves(state).includes(move), `${id} ai played ${move}`);
  });
});

test('a pushed invite replays for the other player', () => {
  const rkey = '3k2j4h5g6f7ab';
  const messages = [
    { sender: { did: 'did:me' }, sentAt: '2026-11-11T00:00:00.000Z', text: gameLine(rkey, 'chess', 'invite', 'w') },
    { sender: { did: 'did:them' }, sentAt: '2026-11-11T00:00:01.000Z', text: gameLine(rkey, 'chess', 'accept') },
    { sender: { did: 'did:me' }, sentAt: '2026-11-11T00:00:02.000Z', text: gameLine(rkey, 'chess', 'move', 'e2e4') },
  ];
  const mine = replayGame(messages, rkey, 'did:me');
  assert.equal(mine.you, 'w');
  assert.equal(mine.accepted, true);
  assert.equal(mine.state.moves.at(-1), 'e2e4');
  const theirs = replayGame(messages, rkey, 'did:them');
  assert.equal(theirs.you, 'b');
  assert.equal(theirs.state.turn, 'b');
  assert.equal(parseGameMessage(messages[0].text).kind, 'invite');
});

test('the games page shows a sample board for every game', () => {
  const html = gamesPageHtml();
  ['Lines of Action', 'Chess', 'Checkers', 'Reversi', 'Fox and hounds', 'Breakthrough', 'Connect Four', 'Five in a row', 'Mancala', 'Table soccer'].forEach((name) => {
    assert.ok(html.includes(name));
  });
  assert.ok(html.indexOf('data-game="lines"') < html.indexOf('data-game="chess"'));
  assert.ok(html.includes('Play AI'));
  assert.ok(html.includes('LibreSky player'));
  assert.ok(html.includes('marble'));
  const chess = boardHtml(startGame('chess'), { quiet: true });
  assert.ok(chess.includes('fill="#ffffff"'));
  assert.ok(chess.includes('stroke="#000000"'));
  assert.ok(chess.includes('fill="#000000"'));
  assert.ok(chess.includes('stroke="#ffffff"'));
  assert.ok(chess.includes('width="64" height="64"'));
  ['chess', 'checkers', 'reversi', 'fox', 'break', 'five', 'four', 'mancala', 'lines'].forEach((id) => {
    const sample = sampleState(id);
    assert.ok(sample.moves.length > 0, `${id} sample did not play`);
    assert.ok(boardHtml(sample, { quiet: true }).includes('marble-frame'));
  });
});

function name(sq) {
  const file = 'abcdefgh'.indexOf(sq[0]);
  const rank = Number(sq[1]);
  return (8 - rank) * 8 + file;
}
