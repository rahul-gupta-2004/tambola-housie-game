import crypto from 'node:crypto';
import { DIVIDENDS } from '../engine/dividendCheck.js';
import { START_COINS } from '../engine/wallet.js';

export const rooms = new Map();

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function makeRoomCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

export function createPlayer({ name, avatar, birthday }) {
  return {
    id: crypto.randomUUID(),
    token: crypto.randomBytes(18).toString('hex'),
    name: String(name || 'player').slice(0, 20).toLowerCase(),
    avatar: avatar || '🙂',
    birthday: Boolean(birthday),
    wallet: START_COINS,
    tickets: [],
    marks: [],
    miniWin: null,
    bogeys: 0,
    spent: 0,
    fastestClaimTurn: null,
    connected: true,
    sideBet: null,
    wallBet: null,
    slotUsed: false,
    partySpun: false,
    seenEvents: new Set()
  };
}

export function createRoom(host) {
  const code = makeRoomCode();
  const room = {
    code,
    hostId: host.id,
    players: new Map([[host.id, host]]),
    phase: 'lobby', // lobby | playing | ended
    called: [],
    remaining: [],
    drawId: 0,
    golden: null,
    pot: 0,
    split: Object.fromEntries(DIVIDENDS.map((d) => [d.id, d.share])),
    claims: {}, // dividendId -> { winners: [playerId], amount, turn }
    races: new Map(),
    chain: null, // { dividendId, claims }
    autoMark: true,
    customCallouts: {},
    ownedNumbers: {}, // number -> playerId
    auction: null,
    temp: { hot: 0, cold: 0, votes: {} },
    hallOfShame: [],
    log: [],
    quiz: null,
    tune: null,
    finalCall: null, // { playerId, amount, expiresAt }
    createdAt: Date.now()
  };
  rooms.set(code, room);
  return room;
}

export function publicPlayer(room, player) {
  const calledSet = new Set(room.called);
  const hits = player.tickets.flat(2).filter((n) => n && calledSet.has(n)).length;
  const total = player.tickets.flat(2).filter(Boolean).length;
  const remainingToWin = total ? total - hits : 99;
  const emotion =
    player.bogeys > 0 && room.called.length < 20 ? '😢'
    : remainingToWin <= 2 && room.phase === 'playing' ? '🥵'
    : player.miniWin ? '🥳'
    : hits >= 5 ? '😄'
    : '🙂';
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar,
    birthday: player.birthday,
    wallet: player.wallet,
    ticketCount: player.tickets.length,
    miniWin: player.miniWin,
    bogeys: player.bogeys,
    spent: player.spent,
    connected: player.connected,
    hits,
    emotion,
    isHost: player.id === room.hostId
  };
}

export function snapshot(room, forPlayer) {
  return {
    code: room.code,
    phase: room.phase,
    hostId: room.hostId,
    called: room.called,
    drawId: room.drawId,
    golden: room.golden,
    pot: room.pot,
    split: room.split,
    claims: room.claims,
    chain: room.chain
      ? { dividendId: room.chain.dividendId, players: room.chain.claims.map((c) => c.playerId) }
      : null,
    autoMark: room.autoMark,
    autoMarkLocked: room.called.length >= 85,
    customCallouts: room.customCallouts,
    ownedNumbers: room.ownedNumbers,
    temp: { hot: room.temp.hot, cold: room.temp.cold },
    hallOfShame: room.hallOfShame,
    log: room.log.slice(-30),
    quiz: room.quiz ? { q: room.quiz.q, options: room.quiz.options, prize: room.quiz.prize } : null,
    tune: room.tune ? { clipId: room.tune.clipId, notes: room.tune.notes } : null,
    finalCall: room.finalCall
      ? { playerId: room.finalCall.playerId, amount: room.finalCall.amount, expiresAt: room.finalCall.expiresAt }
      : null,
    players: [...room.players.values()].map((p) => publicPlayer(room, p)),
    you: forPlayer
      ? {
          id: forPlayer.id,
          wallet: forPlayer.wallet,
          tickets: forPlayer.tickets,
          marks: forPlayer.marks,
          miniWin: forPlayer.miniWin,
          sideBet: forPlayer.sideBet,
          wallBet: forPlayer.wallBet,
          slotUsed: forPlayer.slotUsed,
          partySpun: forPlayer.partySpun,
          isHost: forPlayer.id === room.hostId
        }
      : null,
    summary: room.phase === 'ended' ? buildSummary(room) : null
  };
}

export function buildSummary(room) {
  const players = [...room.players.values()];
  const calledSet = new Set(room.called);
  const hits = (p) => p.tickets.flat(2).filter((n) => n && calledSet.has(n)).length;
  const pick = (list, score, dir = 1) =>
    [...list].sort((a, b) => dir * (score(b) - score(a)))[0];
  const name = (p) => (p ? { name: p.name, avatar: p.avatar } : null);
  return {
    luckiest: name(pick(players, hits)),
    fastestFinger: name(
      pick(players.filter((p) => p.fastestClaimTurn != null), (p) => -p.fastestClaimTurn)
    ),
    biggestSpender: name(pick(players, (p) => p.spent)),
    mostBogeys: name(pick(players, (p) => p.bogeys))
  };
}
