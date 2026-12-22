import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTicket } from '../src/engine/ticketGen.js';
import { dividendReady } from '../src/engine/dividendCheck.js';
import { updateWallet } from '../src/engine/wallet.js';
import { openRace, addClaim, resolveRace, settleChain } from '../src/engine/claimRace.js';

test('ticket is valid 3x9 with 15 numbers, 5 per row', () => {
  for (let i = 0; i < 200; i++) {
    const ticket = makeTicket();
    assert.equal(ticket.length, 3);
    for (const row of ticket) {
      assert.equal(row.length, 9);
      assert.equal(row.filter(Boolean).length, 5);
    }
    const numbers = ticket.flat().filter(Boolean);
    assert.equal(numbers.length, 15);
    assert.equal(new Set(numbers).size, 15);
    for (let col = 0; col < 9; col++) {
      const values = ticket.map((r) => r[col]).filter(Boolean);
      assert.ok(values.length >= 1);
      for (const v of values) {
        const lo = col === 0 ? 1 : col * 10;
        const hi = col === 8 ? 90 : col * 10 + 9;
        assert.ok(v >= lo && v <= hi, `${v} in column ${col}`);
      }
    }
  }
});

test('wallet clamps 0..1000', () => {
  const p = { wallet: 500 };
  updateWallet(p, 900); assert.equal(p.wallet, 1000);
  updateWallet(p, -2000); assert.equal(p.wallet, 0);
});

test('dividends: breakfast is columns 1-3 band', () => {
  const ticket = makeTicket();
  const band = ticket.flatMap((row) => row.slice(0, 3)).filter(Boolean);
  assert.equal(dividendReady('breakfast', ticket, new Set(band), 1), true);
  assert.equal(dividendReady('early5', ticket, new Set(band.slice(0, 4)), 1), band.length >= 5 ? false : false);
  const all = new Set(ticket.flat().filter(Boolean));
  assert.equal(dividendReady('fullhouse', ticket, all, 1), true);
});

test('claim race: single winner, chain on tie, split settles', () => {
  const race = openRace('early5');
  addClaim(race, { playerId: 'a' });
  assert.equal(resolveRace(race).type, 'winner');
  addClaim(race, { playerId: 'b' });
  const chain = resolveRace(race);
  assert.equal(chain.type, 'chain');
  const settled = settleChain(chain.claims, 'split');
  assert.equal(settled.winners.length, 2);
  assert.equal(settled.split, true);
});
