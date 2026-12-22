import { rooms, createRoom, createPlayer, snapshot } from '../store/rooms.js';
import { makeTicket } from '../engine/ticketGen.js';
import { DIVIDENDS, dividendReady } from '../engine/dividendCheck.js';
import { updateWallet } from '../engine/wallet.js';
import { openRace, addClaim, resolveRace, settleChain, GRACE_MS } from '../engine/claimRace.js';
import callouts from '../data/callouts.json' with { type: 'json' };
import quizzes from '../data/quizzes.json' with { type: 'json' };
import songs from '../data/songs.json' with { type: 'json' };

const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

export function registerHandlers(io) {
  function sync(room) {
    for (const player of room.players.values()) {
      if (player.socketId) io.to(player.socketId).emit('room:sync', snapshot(room, player));
    }
  }
  function log(room, text) {
    room.log.push({ text, turn: room.called.length, serverTs: Date.now() });
  }
  // big on-screen announcement for every bet / prize result, with the prize given
  function announce(room, { icon = '🏆', title, text, amount = 0, playerId = null }) {
    io.to(room.code).emit('room:announce', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      icon, title, text, amount, playerId,
      turn: room.called.length, serverTs: Date.now()
    });
    log(room, text);
  }
  function fail(socket, message) {
    socket.emit('room:error', { message });
  }
  // returns true if this clientEventId was already processed (retry)
  function dedupe(player, clientEventId) {
    if (!clientEventId) return false;
    if (player.seenEvents.has(clientEventId)) return true;
    player.seenEvents.add(clientEventId);
    if (player.seenEvents.size > 500) player.seenEvents.clear();
    return false;
  }
  function prizeAmount(room, dividendId) {
    const total = Object.values(room.split).reduce((a, b) => a + b, 0) || 1;
    return Math.round((room.pot * (room.split[dividendId] || 0)) / total);
  }

  function payClaim(room, dividendId, winners, split) {
    const amount = prizeAmount(room, dividendId);
    const each = split ? Math.floor(amount / winners.length) : amount;
    for (const claim of winners) {
      const player = room.players.get(claim.playerId);
      if (!player) continue;
      updateWallet(player, each);
      if (dividendId !== 'fullhouse') player.miniWin = dividendId;
      if (player.fastestClaimTurn == null || room.called.length < player.fastestClaimTurn) {
        player.fastestClaimTurn = room.called.length;
      }
      announce(room, {
        icon: dividendId === 'fullhouse' ? '🏠' : '🏆',
        title: `${player.name} won ${dividendId.replace('fullhouse', 'full house').replace('early5', 'early 5')}`,
        text: `${player.name} won ${dividendId} and got ${each} coins`,
        amount: each,
        playerId: player.id
      });
    }
    room.claims[dividendId] = {
      winners: winners.map((w) => w.playerId),
      amount: each,
      turn: room.called.length
    };
    if (dividendId === 'fullhouse') {
      const winner = room.players.get(winners[0].playerId);
      for (const bettor of room.players.values()) {
        if (bettor.wallBet === winner.id) {
          updateWallet(bettor, 50);
          announce(room, {
            icon: '🧱', title: `${bettor.name} won the betting wall`,
            text: `${bettor.name} backed ${winner.name} for full house and got 50 coins`,
            amount: 50, playerId: bettor.id
          });
        }
        bettor.wallBet = null;
      }
      room.finalCall = {
        playerId: winner.id,
        amount: each,
        expiresAt: Date.now() + 10000
      };
      setTimeout(() => {
        if (room.finalCall && room.finalCall.playerId === winner.id) {
          room.finalCall = null;
          room.phase = 'ended';
          log(room, 'full house paid out. game over.');
          sync(room);
        }
      }, 10000);
    }
  }

  io.on('connection', (socket) => {
    let room = null;
    let player = null;

    function bind(r, p) {
      room = r;
      player = p;
      player.socketId = socket.id;
      player.connected = true;
      socket.join(room.code);
      socket.emit('room:joined', {
        code: room.code,
        playerId: player.id,
        playerToken: player.token
      });
      sync(room);
    }

    socket.on('room:create', ({ name, avatar, birthday } = {}) => {
      const host = createPlayer({ name, avatar, birthday });
      const r = createRoom(host);
      log(r, `${host.name} created the room`);
      bind(r, host);
    });

    socket.on('room:join', ({ code, name, avatar, birthday, playerToken } = {}) => {
      const r = rooms.get(String(code || '').toUpperCase());
      if (!r) return fail(socket, 'room not found. check the 4 letter code.');
      if (playerToken) {
        const existing = [...r.players.values()].find((p) => p.token === playerToken);
        if (existing) return bind(r, existing);
      }
      if (r.players.size >= 15) return fail(socket, 'room is full (15 players).');
      const guest = createPlayer({ name, avatar, birthday });
      r.players.set(guest.id, guest);
      log(r, `${guest.name} joined${guest.birthday ? ' 🎂 birthday today' : ''}`);
      bind(r, guest);
    });

    socket.on('room:config', ({ split, autoMark, customCallouts } = {}) => {
      if (!room || player.id !== room.hostId) return;
      if (split && room.phase === 'lobby') {
        for (const d of DIVIDENDS) {
          if (Number.isFinite(split[d.id])) room.split[d.id] = Math.max(0, Math.min(60, split[d.id]));
        }
      }
      if (typeof autoMark === 'boolean') room.autoMark = autoMark;
      if (customCallouts) room.customCallouts = { ...room.customCallouts, ...customCallouts };
      sync(room);
    });

    socket.on('ticket:buy', ({ count, clientEventId } = {}) => {
      if (!room || dedupe(player, clientEventId)) return;
      const wanted = Math.max(1, Math.min(2, Number(count) || 1));
      if (player.tickets.length + wanted > 2) return fail(socket, 'max 2 tickets per player.');
      const cost = wanted * 100;
      if (player.wallet < cost) return fail(socket, 'not enough coins for tickets.');
      updateWallet(player, -cost);
      player.spent += cost;
      room.pot += cost;
      for (let i = 0; i < wanted; i++) player.tickets.push(makeTicket());
      log(room, `${player.name} bought ${wanted} ticket${wanted > 1 ? 's' : ''}`);
      sync(room);
    });

    socket.on('game:start', () => {
      if (!room || player.id !== room.hostId || room.phase !== 'lobby') return;
      room.phase = 'playing';
      room.remaining = shuffle(Array.from({ length: 90 }, (_, i) => i + 1));
      room.golden = 1 + Math.floor(Math.random() * 90);
      log(room, `game started. golden number is ${room.golden}.`);
      sync(room);
    });

    socket.on('game:draw', () => {
      if (!room || player.id !== room.hostId || room.phase !== 'playing') return;
      if (!room.remaining.length) return;
      const number = room.remaining.shift();
      room.called.push(number);
      room.drawId++;
      const serverTs = Date.now();
      const callout = room.customCallouts[number] || callouts[number] || `number ${number}`;
      io.to(room.code).emit('game:drawn', { number, drawId: room.drawId, serverTs, callout });

      for (const p of room.players.values()) {
        if (p.sideBet) {
          const won = (number % 2 === 1) === (p.sideBet === 'odd');
          if (won) updateWallet(p, 40);
          announce(room, {
            icon: won ? '🎯' : '💨',
            title: won ? `${p.name} won the side bet` : `${p.name} lost the side bet`,
            text: won
              ? `${p.name} bet ${p.sideBet}, number ${number} landed, got 40 coins`
              : `${p.name} bet ${p.sideBet}, number ${number} landed, lost 20 coins`,
            amount: won ? 40 : -20,
            playerId: p.id
          });
          p.sideBet = null;
        }
        const owner = room.ownedNumbers[number];
        if (owner && owner !== p.id && p.tickets.flat(2).includes(number)) {
          const ownerPlayer = room.players.get(owner);
          if (ownerPlayer) {
            updateWallet(ownerPlayer, 5);
            announce(room, {
              icon: '🔨', title: `${ownerPlayer.name} earned auction rent`,
              text: `${p.name} marked owned number ${number}, ${ownerPlayer.name} got 5 coins`,
              amount: 5, playerId: ownerPlayer.id
            });
          }
        }
        if (p.birthday && p.tickets.flat(2).includes(number)) {
          updateWallet(p, 10);
          io.to(room.code).emit('room:cheer', { playerId: p.id, reason: 'birthday number' });
          announce(room, {
            icon: '🎂', title: `birthday bonus for ${p.name}`,
            text: `${p.name}'s birthday number ${number} landed, got 10 coins`,
            amount: 10, playerId: p.id
          });
        }
      }

      if (room.called.length % 12 === 0 && room.called.length < 90) {
        const quiz = quizzes[Math.floor(Math.random() * quizzes.length)];
        room.quiz = { ...quiz, prize: 40 + Math.floor(Math.random() * 5) * 20, answeredBy: new Set() };
        log(room, 'quiz intermission');
      }
      if (Math.random() < 0.12 && !room.tune) {
        room.tune = songs[Math.floor(Math.random() * songs.length)];
        io.to(room.code).emit('tune:play', { clipId: room.tune.clipId, notes: room.tune.notes });
      }
      if (room.called.length >= 90) room.phase = 'ended';
      sync(room);
    });

    socket.on('ticket:mark', ({ number } = {}) => {
      if (!room) return;
      const n = Number(number);
      if (!player.tickets.flat(2).includes(n)) return;
      player.marks = player.marks.includes(n)
        ? player.marks.filter((m) => m !== n)
        : [...player.marks, n];
      sync(room);
    });

    socket.on('claim:submit', ({ dividendId, ticketIndex, clientEventId } = {}) => {
      if (!room || room.phase !== 'playing' || dedupe(player, clientEventId)) return;
      if (room.claims[dividendId]) return fail(socket, 'that prize is already claimed.');
      const ticket = player.tickets[ticketIndex] || player.tickets[0];
      if (!ticket) return fail(socket, 'buy a ticket first.');
      if (dividendId !== 'fullhouse' && player.miniWin) {
        return fail(socket, 'you already won a mini prize. chase full house now.');
      }
      const calledSet = new Set(room.called);
      if (!dividendReady(dividendId, ticket, calledSet, room.golden)) {
        const penalty = Math.min(20, player.wallet);
        updateWallet(player, -penalty);
        player.bogeys++;
        room.hallOfShame.unshift({
          text: `${player.name} bogey claimed ${dividendId}`,
          turn: room.called.length
        });
        announce(room, {
          icon: '🙈', title: `bogey by ${player.name}`,
          text: `${player.name} falsely claimed ${dividendId}, lost ${penalty} coins`,
          amount: -penalty, playerId: player.id
        });
        sync(room);
        return;
      }
      let race = room.races.get(dividendId);
      if (!race) {
        race = openRace(dividendId);
        room.races.set(dividendId, race);
        setTimeout(() => {
          room.races.delete(dividendId);
          const result = resolveRace(race);
          if (result.type === 'winner') {
            payClaim(room, dividendId, [result.claim], false);
          } else if (result.type === 'chain') {
            room.chain = { dividendId, claims: result.claims };
            log(room, `chain reaction on ${dividendId}: ${result.claims.length} valid claims`);
          }
          sync(room);
        }, GRACE_MS);
      }
      addClaim(race, { playerId: player.id, ticketIndex, serverTs: Date.now() });
      sync(room);
    });

    socket.on('chain:settle', ({ method } = {}) => {
      if (!room || !room.chain || player.id !== room.hostId) return;
      const { dividendId, claims } = room.chain;
      const { winners, split } = settleChain(claims, method || 'split');
      room.chain = null;
      log(room, `chain reaction settled by ${method || 'split'}`);
      payClaim(room, dividendId, winners, split);
      sync(room);
    });

    socket.on('finalcall:flip', () => {
      if (!room || !room.finalCall || room.finalCall.playerId !== player.id) return;
      const { amount } = room.finalCall;
      room.finalCall = null;
      if (Math.random() < 0.5) {
        updateWallet(player, amount);
        announce(room, {
          icon: '🪙', title: `${player.name} flipped heads`,
          text: `${player.name} doubled the full house prize and got ${amount} extra coins`,
          amount, playerId: player.id
        });
      } else {
        const share = Math.floor(amount / room.players.size);
        for (const p of room.players.values()) if (p.id !== player.id) updateWallet(p, share);
        updateWallet(player, -amount + share);
        announce(room, {
          icon: '🪙', title: `${player.name} flipped tails`,
          text: `${player.name} split the full house prize, everyone got ${share} coins`,
          amount: share, playerId: player.id
        });
      }
      room.phase = 'ended';
      sync(room);
    });

    socket.on('bet:side', ({ choice, clientEventId } = {}) => {
      if (!room || dedupe(player, clientEventId) || player.sideBet) return;
      if (player.wallet < 20) return fail(socket, 'side bet needs 20 coins.');
      updateWallet(player, -20);
      player.spent += 20;
      player.sideBet = choice === 'even' ? 'even' : 'odd';
      sync(room);
    });

    socket.on('bet:wall', ({ targetId, clientEventId } = {}) => {
      if (!room || dedupe(player, clientEventId) || player.wallBet) return;
      if (room.called.length >= 70) return fail(socket, 'betting wall closed for the last 20 numbers.');
      if (player.wallet < 10) return fail(socket, 'wall bet needs 10 coins.');
      updateWallet(player, -10);
      player.spent += 10;
      player.wallBet = targetId;
      log(room, `${player.name} bet on the wall`);
      sync(room);
    });

    socket.on('auction:bid', ({ number, bid, clientEventId } = {}) => {
      if (!room || dedupe(player, clientEventId)) return;
      const n = Number(number);
      const amount = Math.max(10, Math.min(100, Number(bid) || 30));
      if (!n || n < 1 || n > 90 || room.called.includes(n)) return fail(socket, 'pick an uncalled number 1 to 90.');
      if (room.ownedNumbers[n]) return fail(socket, 'that number is already owned.');
      if (player.wallet < amount) return fail(socket, 'not enough coins for that bid.');
      updateWallet(player, -amount);
      player.spent += amount;
      room.ownedNumbers[n] = player.id;
      log(room, `${player.name} owns number ${n} for ${amount} coins`);
      sync(room);
    });

    socket.on('reaction:send', ({ emoji } = {}) => {
      if (!room) return;
      io.to(room.code).emit('reaction:float', {
        emoji: String(emoji || '🔥').slice(0, 4),
        playerId: player.id,
        serverTs: Date.now()
      });
    });

    socket.on('sound:play', ({ clipId } = {}) => {
      if (!room) return;
      io.to(room.code).emit('sound:play', { clipId: String(clipId || 'cheer'), playerId: player.id });
    });

    socket.on('temp:vote', ({ vote } = {}) => {
      if (!room || room.temp.votes[player.id]) return;
      const key = vote === 'cold' ? 'cold' : 'hot';
      room.temp[key]++;
      room.temp.votes[player.id] = key;
      sync(room);
    });

    socket.on('quiz:answer', ({ option } = {}) => {
      if (!room || !room.quiz || room.quiz.answeredBy.has(player.id)) return;
      room.quiz.answeredBy.add(player.id);
      if (option === room.quiz.answer) {
        updateWallet(player, room.quiz.prize);
        announce(room, {
          icon: '🧠', title: `${player.name} won the quiz`,
          text: `${player.name} answered first and got ${room.quiz.prize} coins`,
          amount: room.quiz.prize, playerId: player.id
        });
        room.quiz = null;
      }
      sync(room);
    });

    socket.on('tune:guess', ({ title } = {}) => {
      if (!room || !room.tune) return;
      if (String(title || '').trim().toLowerCase() === room.tune.title) {
        updateWallet(player, 25);
        announce(room, {
          icon: '🎵', title: `${player.name} named the tune`,
          text: `${player.name} guessed the song and got 25 coins`,
          amount: 25, playerId: player.id
        });
        room.tune = null;
        sync(room);
      }
    });

    socket.on('slot:spin', ({ clientEventId } = {}) => {
      if (!room || dedupe(player, clientEventId) || player.slotUsed) return;
      player.slotUsed = true;
      const faces = ['🍒', '🍋', '🔔', '⭐', '🍀', '💎'];
      const result = [0, 1, 2].map(() => faces[Math.floor(Math.random() * faces.length)]);
      const unique = new Set(result).size;
      const prize = unique === 1 ? 200 : unique === 2 ? 60 : 15;
      updateWallet(player, prize);
      socket.emit('slot:result', { result, prize });
      announce(room, {
        icon: '🎰', title: `${player.name} spun the slots`,
        text: `${player.name} got ${result.join(' ')} and won ${prize} coins`,
        amount: prize, playerId: player.id
      });
      sync(room);
    });

    socket.on('party:spin', ({ clientEventId } = {}) => {
      if (!room || room.phase !== 'ended' || dedupe(player, clientEventId) || player.partySpun) return;
      player.partySpun = true;
      const prize = [0, 25, 50, 100, 200][Math.floor(Math.random() * 5)];
      updateWallet(player, prize);
      socket.emit('party:result', { prize });
      announce(room, {
        icon: '🎡', title: `${player.name} after-party spin`,
        text: prize ? `${player.name} spun and got ${prize} coins` : `${player.name} spun and got no prize`,
        amount: prize, playerId: player.id
      });
      sync(room);
    });

    socket.on('disconnect', () => {
      if (player) {
        player.connected = false;
        if (room) sync(room);
      }
    });
  });
}
