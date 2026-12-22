import { useState } from 'react';
import { motion } from 'framer-motion';

const SLOT_FACES = ['🍒', '🍋', '🔔', '⭐', '🍀', '💎'];
const WALL_PICKS = ['you', 'priya', 'arjun', 'meera', 'kabir'];

export default function CoinsPanel({
  coins, setCoins, called, sideBet, setSideBet, owned, setOwned,
  setMessage, fullHouseReady
}) {
  const [auctionNumber, setAuctionNumber] = useState('');
  const [auctionBid, setAuctionBid] = useState(30);
  const [wallPick, setWallPick] = useState(null);
  const [slots, setSlots] = useState(['🍒', '🍋', '🔔']);
  const [spinning, setSpinning] = useState(false);
  const [flipResult, setFlipResult] = useState(null);

  const lastTwenty = called.length >= 70;

  function placeSideBet(choice) {
    if (sideBet || coins < 20) return;
    setCoins(coins - 20);
    setSideBet(choice);
    setMessage(`side bet placed: next number ${choice}, 20 coins. draw to settle.`);
  }

  function bidAuction() {
    const number = Number(auctionNumber);
    if (!number || number < 1 || number > 90 || called.includes(number)) {
      setMessage('pick an uncalled number between 1 and 90 for the auction.');
      return;
    }
    if (coins < auctionBid) {
      setMessage('not enough coins for that bid.');
      return;
    }
    setCoins(coins - auctionBid);
    setOwned({ number, bid: auctionBid });
    setMessage(`you own number ${number} for ${auctionBid} coins. when it is called you earn double back.`);
  }

  function placeWallBet(pick) {
    if (wallPick || lastTwenty || coins < 10) return;
    setCoins(coins - 10);
    setWallPick(pick);
    setMessage(`betting wall: 10 coins on ${pick} for full house.`);
  }

  function spinSlots() {
    if (spinning) return;
    if (coins >= 1000) {
      setMessage('slot machine is capped at 1000 coins. you are already there.');
      return;
    }
    setSpinning(true);
    let ticks = 0;
    const timer = setInterval(() => {
      setSlots([0, 1, 2].map(() => SLOT_FACES[Math.floor(Math.random() * SLOT_FACES.length)]));
      ticks++;
      if (ticks > 10) {
        clearInterval(timer);
        const final = [0, 1, 2].map(() => SLOT_FACES[Math.floor(Math.random() * SLOT_FACES.length)]);
        setSlots(final);
        setSpinning(false);
        const unique = new Set(final).size;
        const prize = unique === 1 ? 200 : unique === 2 ? 60 : 15;
        setCoins((value) => Math.min(1000, value + prize));
        setMessage(
          unique === 1
            ? `jackpot ${final.join(' ')}. plus ${prize} coins.`
            : `slots paid ${prize} coins. balance capped at 1000.`
        );
      }
    }, 90);
  }

  function allOrNothing() {
    const win = Math.random() < 0.5;
    setFlipResult(win ? 'heads: full house prize doubles' : 'tails: full house prize splits with the room');
    setMessage(win ? 'coin flip won. your full house prize doubles.' : 'coin flip lost. full house prize splits with the room.');
  }

  return (
    <section className="mt-5 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(11,79,113,0.12)] ring-1 ring-sky-100">
      <h2 className="font-display text-xl font-extrabold text-deep">betting &amp; coins</h2>
      <p className="text-xs font-bold text-navy/50">virtual coins only, no real cash</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-skypale p-3">
          <p className="font-display font-extrabold text-deep">side bet predictor</p>
          <p className="text-xs font-bold text-navy/55">20 coins, next number odd or even, pays double</p>
          <div className="mt-2 flex gap-2">
            {['odd', 'even'].map((choice) => (
              <motion.button
                key={choice}
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={Boolean(sideBet) || coins < 20}
                onClick={() => placeSideBet(choice)}
                className={`flex-1 rounded-full py-2 text-sm font-extrabold text-white disabled:opacity-50 ${
                  sideBet === choice ? 'bg-amber-500' : 'bg-deep'
                }`}
              >
                {choice}
              </motion.button>
            ))}
          </div>
          {sideBet && <p className="mt-1.5 text-xs font-extrabold text-amber-600">live bet: {sideBet}</p>}
        </div>

        <div className="rounded-2xl bg-skypale p-3">
          <p className="font-display font-extrabold text-deep">number auction</p>
          <p className="text-xs font-bold text-navy/55">own a lucky number, earn double when it lands</p>
          {owned ? (
            <p className="mt-2 text-sm font-extrabold text-mintdeep">
              you own {owned.number} · bid {owned.bid} coins
            </p>
          ) : (
            <div className="mt-2 flex gap-1.5">
              <input
                value={auctionNumber}
                onChange={(event) => setAuctionNumber(event.target.value.replace(/\D/g, '').slice(0, 2))}
                placeholder="no."
                className="w-16 rounded-full border-2 border-sky-200 bg-white px-3 py-1.5 text-center text-sm font-extrabold outline-none focus:border-sky-400"
              />
              <input
                type="range"
                min="10"
                max="100"
                step="10"
                value={auctionBid}
                onChange={(event) => setAuctionBid(Number(event.target.value))}
                className="min-w-0 flex-1 accent-emerald-500"
              />
              <button
                type="button"
                onClick={bidAuction}
                className="rounded-full bg-deep px-3 py-1.5 text-sm font-extrabold text-white"
              >
                bid {auctionBid}
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-skypale p-3">
          <p className="font-display font-extrabold text-deep">live betting wall</p>
          <p className="text-xs font-bold text-navy/55">
            10 coins on the full house winner, closes before the last 20 numbers
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {WALL_PICKS.map((pick) => (
              <button
                key={pick}
                type="button"
                disabled={Boolean(wallPick) || lastTwenty || coins < 10}
                onClick={() => placeWallBet(pick)}
                className={`rounded-full px-3 py-1.5 text-sm font-extrabold disabled:opacity-50 ${
                  wallPick === pick ? 'bg-amber-500 text-white' : 'bg-white text-deep ring-2 ring-sky-200'
                }`}
              >
                {pick}
              </button>
            ))}
          </div>
          {lastTwenty && !wallPick && (
            <p className="mt-1.5 text-xs font-extrabold text-coraldeep">wall closed, last 20 numbers</p>
          )}
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 p-3 ring-1 ring-amber-100">
          <p className="font-display font-extrabold text-deep">slot machine refill</p>
          <p className="text-xs font-bold text-navy/55">free spin, balance capped at 1000 coins</p>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex gap-1.5">
              {slots.map((face, index) => (
                <motion.span
                  key={index}
                  animate={spinning ? { y: [0, -6, 0] } : { y: 0 }}
                  transition={{ repeat: spinning ? Infinity : 0, duration: 0.25, delay: index * 0.06 }}
                  className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl shadow ring-1 ring-amber-200"
                >
                  {face}
                </motion.span>
              ))}
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={spinning}
              onClick={spinSlots}
              className="rounded-full bg-gradient-to-r from-amber-400 to-coraldeep px-4 py-2.5 font-display font-extrabold text-white shadow disabled:opacity-60"
            >
              {spinning ? 'spinning' : 'spin'}
            </motion.button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-deep p-3.5 text-white">
        <div>
          <p className="font-display font-extrabold">all or nothing final call</p>
          <p className="text-xs font-bold text-white/65">
            {fullHouseReady
              ? 'flip before claiming full house: double it or split with the room'
              : 'unlocks when a ticket is one number from full house'}
          </p>
          {flipResult && <p className="mt-1 text-sm font-extrabold text-gold">{flipResult}</p>}
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          disabled={!fullHouseReady || Boolean(flipResult)}
          onClick={allOrNothing}
          className="rounded-full bg-gradient-to-r from-gold to-amber-500 px-4 py-2.5 font-display font-extrabold text-amber-900 shadow disabled:opacity-40"
        >
          🪙 flip coin
        </motion.button>
      </div>
    </section>
  );
}
