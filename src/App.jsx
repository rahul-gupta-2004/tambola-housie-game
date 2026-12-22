import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { PRIZES, prizeReady, prizeProgress } from './prizes.js';
import RoomPanel from './RoomPanel.jsx';
import CoinsPanel from './CoinsPanel.jsx';
import MiniGamesPanel from './MiniGamesPanel.jsx';
import SummaryPanel from './SummaryPanel.jsx';

const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i);

function makeTicket() {
  const columns = [
    range(1, 9), range(10, 19), range(20, 29), range(30, 39), range(40, 49),
    range(50, 59), range(60, 69), range(70, 79), range(80, 90)
  ].map((list) => shuffle(list));

  let rows;
  do {
    rows = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
    const counts = Array(9).fill(0);

    for (let col = 0; col < 9; col++) {
      const row = Math.floor(Math.random() * 3);
      rows[row][col] = columns[col].pop();
      counts[col]++;
    }

    let added = 9;
    while (added < 15) {
      const col = Math.floor(Math.random() * 9);
      const row = Math.floor(Math.random() * 3);
      if (!rows[row][col] && counts[col] < 3 && rows[row].filter(Boolean).length < 5) {
        rows[row][col] = columns[col].pop();
        counts[col]++;
        added++;
      }
    }
  } while (rows.some((row) => row.filter(Boolean).length !== 5));

  for (let col = 0; col < 9; col++) {
    const values = rows.map((row) => row[col]).filter(Boolean).sort((a, b) => a - b);
    let index = 0;
    for (let row = 0; row < 3; row++) {
      if (rows[row][col]) rows[row][col] = values[index++];
    }
  }
  return rows;
}

function Coin({ className = 'h-5 w-5 text-sm' }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-200 via-gold to-amber-500 font-display font-extrabold text-amber-800 shadow-[inset_0_-2px_0_rgba(0,0,0,0.18),0_2px_4px_rgba(0,0,0,0.15)] ring-2 ring-amber-300 ${className}`}
    >
      c
    </span>
  );
}

function LogoBadge({ small = false }) {
  return (
    <div className={`hexagon grid place-items-center bg-white shadow-md ring-1 ring-navy/10 ${small ? 'h-12 w-20' : 'h-20 w-32'}`}>
      <div className="text-center leading-none">
        <p className={`font-display font-semibold italic text-sky-500 ${small ? 'text-[10px]' : 'text-sm'}`}>classic</p>
        <p className={`font-display font-extrabold tracking-wide text-[#6b3f22] ${small ? 'text-xs' : 'text-xl'}`}>tambola</p>
        <p className="mt-0.5 flex justify-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-coral" />
          <span className="h-1.5 w-1.5 rounded-full bg-mint" />
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
        </p>
      </div>
    </div>
  );
}

function Doodles() {
  const bits = [
    { text: '7', className: 'left-[4%] top-[12%] text-7xl', tilt: '-10deg', delay: '0s' },
    { text: '42', className: 'right-[5%] top-[18%] text-6xl', tilt: '8deg', delay: '0.8s' },
    { text: '90', className: 'left-[7%] bottom-[14%] text-6xl', tilt: '6deg', delay: '1.6s' },
    { text: '16', className: 'right-[8%] bottom-[22%] text-7xl', tilt: '-7deg', delay: '0.4s' },
    { text: 'ticket', className: 'left-[12%] top-[46%] -rotate-90 text-sm tracking-[0.4em]', tilt: '0deg', delay: '2s' },
    { text: 'housie', className: 'right-[3%] top-[52%] rotate-90 text-sm tracking-[0.4em]', tilt: '0deg', delay: '1.2s' }
  ];
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -left-32 top-24 h-96 w-96 rounded-full bg-skysoft/60 blur-2xl" />
      <div className="absolute -right-24 bottom-10 h-[28rem] w-[28rem] rounded-full bg-skysoft/50 blur-2xl" />
      <svg className="absolute inset-x-0 top-0 h-40 w-full text-sky-300/70" viewBox="0 0 1440 160" preserveAspectRatio="none" fill="none">
        <path d="M0 110 C 240 30, 480 150, 720 80 S 1200 20, 1440 90" stroke="currentColor" strokeWidth="2" />
        <path d="M0 135 C 260 60, 500 170, 760 105 S 1220 45, 1440 115" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      {bits.map((bit) => (
        <span
          key={bit.text + bit.className}
          className={`animate-floaty absolute hidden font-display font-extrabold text-sky-300/50 md:block ${bit.className}`}
          style={{ '--tilt': bit.tilt, animationDelay: bit.delay }}
        >
          {bit.text}
        </span>
      ))}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState('rahul');
  const [ticketCount, setTicketCount] = useState(1);
  const [coins, setCoins] = useState(500);
  const [pot, setPot] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [called, setCalled] = useState([]);
  const [remaining, setRemaining] = useState([]);
  const [manualMarks, setManualMarks] = useState(new Set());
  const [autoMark, setAutoMark] = useState(true);
  const [showBoard, setShowBoard] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState('pick your tickets and jump in.');
  const [golden, setGolden] = useState(null);
  const [claims, setClaims] = useState({});
  const [ticketMiniWin, setTicketMiniWin] = useState({});
  const [bogeys, setBogeys] = useState(0);
  const [split, setSplit] = useState(() =>
    Object.fromEntries(PRIZES.map((prize) => [prize.id, prize.share]))
  );
  const [claimLog, setClaimLog] = useState([]);
  const [tab, setTab] = useState('game');
  const [view, setView] = useState('player');
  const [sideBet, setSideBet] = useState(null);
  const [autoDraw, setAutoDraw] = useState(false);
  const [rollFace, setRollFace] = useState(null);
  const [owned, setOwned] = useState(null);
  const rollTimer = useRef(null);

  const lastFive = called.length >= 85;
  const autoMarkOn = autoMark && !lastFive;
  const calledSet = useMemo(() => new Set(called), [called]);
  const lastNumber = called.at(-1);
  const ticketNumbers = useMemo(
    () => new Set(tickets.flat(2).filter(Boolean)),
    [tickets]
  );

  useEffect(() => () => clearTimeout(rollTimer.current), []);

  useEffect(() => {
    if (!autoDraw || screen !== 'game' || rolling || !remaining.length || claims.fullhouse) return;
    const timer = setTimeout(drawNumber, 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDraw, screen, rolling, remaining, called, claims.fullhouse]);

  useEffect(() => {
    if (screen === 'game' && called.length > 0 && called.length % 12 === 0 && !claims.fullhouse) {
      setAutoDraw(false);
      const timer = setTimeout(() => setTab('fun'), 900);
      return () => clearTimeout(timer);
    }
  }, [called.length, screen, claims.fullhouse]);

  useEffect(() => {
    if (claims.fullhouse) {
      setAutoDraw(false);
      const timer = setTimeout(() => setTab('summary'), 1600);
      return () => clearTimeout(timer);
    }
  }, [claims.fullhouse]);

  function startGame() {
    const cost = ticketCount * 100;
    if (coins < cost) {
      setMessage('not enough coins for these tickets.');
      return;
    }
    setCoins(coins - cost);
    setPot(pot + cost);
    setTickets(Array.from({ length: ticketCount }, makeTicket));
    setCalled([]);
    setRemaining(shuffle(range(1, 90)));
    setManualMarks(new Set());
    setGolden(1 + Math.floor(Math.random() * 90));
    setClaims({});
    setTicketMiniWin({});
    setBogeys(0);
    setClaimLog([]);
    setSideBet(null);
    setOwned(null);
    setAutoDraw(false);
    setTab('game');
    setScreen('game');
    setMessage(`${name.trim().toLowerCase() || 'player'} is in. host, draw the first number.`);
    confetti({
      particleCount: 70,
      spread: 75,
      origin: { y: 0.25 },
      colors: ['#63d6a4', '#ff8a70', '#38bdf8', '#ffc53d']
    });
  }

  function drawNumber() {
    if (!remaining.length || rolling) return;
    setRolling(true);
    const ticker = setInterval(() => {
      setRollFace(remaining[Math.floor(Math.random() * remaining.length)]);
    }, 70);
    rollTimer.current = setTimeout(() => {
      clearInterval(ticker);
      setRollFace(null);
      const [number, ...rest] = remaining;
      const nextCalled = [...called, number];
      setRemaining(rest);
      setCalled(nextCalled);
      setRolling(false);
      if (sideBet) {
        const won = (number % 2 === 1) === (sideBet === 'odd');
        if (won) setCoins((value) => value + 40);
        setSideBet(null);
        if (won) setMessage(`side bet won, ${number} is ${sideBet}. plus 40 coins.`);
      }
      if (owned && owned.number === number) {
        setCoins((value) => value + owned.bid * 2);
        setMessage(`your auction number ${number} landed. plus ${owned.bid * 2} coins.`);
        setOwned(null);
      }
      if (ticketNumbers.has(number)) {
        setMessage(`number ${number}. that one is on your ticket.`);
        confetti({
          particleCount: 45,
          spread: 60,
          startVelocity: 28,
          origin: { y: 0.35 },
          colors: ['#63d6a4', '#ffc53d', '#38bdf8']
        });
      } else if (nextCalled.length >= 85) {
        setMessage(`number ${number}. auto-mark is off for the last 5 turns. tap your numbers.`);
      } else {
        setMessage(`number ${number} called.`);
      }
    }, 650);
  }

  function toggleMark(number) {
    if (!number || autoMarkOn) return;
    setManualMarks((prev) => {
      const next = new Set(prev);
      if (next.has(number)) next.delete(number);
      else next.add(number);
      return next;
    });
  }

  function resetGame() {
    setCoins(500);
    setPot(0);
    setTickets([]);
    setCalled([]);
    setRemaining([]);
    setManualMarks(new Set());
    setAutoMark(true);
    setGolden(null);
    setClaims({});
    setTicketMiniWin({});
    setBogeys(0);
    setClaimLog([]);
    setAutoDraw(false);
    setTab('game');
    setScreen('home');
    setMessage('pick your tickets and jump in.');
  }

  const splitTotal = Object.values(split).reduce((a, b) => a + b, 0) || 1;
  const prizeAmount = (prize) => Math.round((pot * split[prize.id]) / splitTotal);

  function claimPrize(prize, ticketIndex) {
    if (claims[prize.id]) return;
    const ticket = tickets[ticketIndex];
    const isMini = prize.id !== 'fullhouse';
    if (isMini && ticketMiniWin[ticketIndex]) {
      setMessage(`ticket ${ticketIndex + 1} already won a mini prize. it can still chase full house.`);
      return;
    }
    if (!prizeReady(prize.id, ticket, calledSet, golden)) {
      const penalty = Math.min(20, coins);
      setCoins(coins - penalty);
      setBogeys(bogeys + 1);
      setClaimLog((log) => [
        { text: `bogey claim for ${prize.name} on ticket ${ticketIndex + 1}`, turn: called.length },
        ...log
      ]);
      setMessage(`bogey. ${prize.name} is not ready on ticket ${ticketIndex + 1}. minus ${penalty} coins.`);
      return;
    }
    const amount = prizeAmount(prize);
    setClaims({ ...claims, [prize.id]: { ticket: ticketIndex, amount, turn: called.length } });
    if (isMini) setTicketMiniWin({ ...ticketMiniWin, [ticketIndex]: prize.id });
    setCoins(coins + amount);
    setClaimLog((log) => [
      { text: `${prize.name} claimed on ticket ${ticketIndex + 1} for ${amount} coins`, turn: called.length },
      ...log
    ]);
    setMessage(`${prize.name} claimed. plus ${amount} coins.`);
    confetti({
      particleCount: prize.id === 'fullhouse' ? 220 : 90,
      spread: 90,
      origin: { y: 0.4 },
      colors: ['#63d6a4', '#ff8a70', '#38bdf8', '#ffc53d']
    });
  }

  const hits = [...ticketNumbers].filter((n) => calledSet.has(n)).length;
  const fullHouseReady = tickets.some(
    (ticket) => ticket.flat().filter(Boolean).filter((n) => calledSet.has(n)).length >= 14
  );

  const readyPrizeCount = PRIZES.filter(
    (prize) =>
      !claims[prize.id] &&
      tickets.some(
        (ticket, index) =>
          prizeReady(prize.id, ticket, calledSet, golden) &&
          (prize.id === 'fullhouse' || !ticketMiniWin[index])
      )
  ).length;

  const isMarked = (number) =>
    Boolean(number) &&
    (autoMarkOn ? calledSet.has(number) : manualMarks.has(number));

  return (
    <div className="relative min-h-dvh font-body text-navy">
      <Doodles />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[520px] flex-col bg-white/85 shadow-[0_24px_70px_rgba(11,79,113,0.28)] backdrop-blur sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:ring-1 sm:ring-sky-200 overflow-clip">
        <header className="relative bg-gradient-to-r from-sky-300 via-skysoft to-sky-300 px-5 pb-5 pt-4">
          <div className="flex items-start justify-between">
            <button
              type="button"
              onClick={screen === 'game' ? resetGame : undefined}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/70 text-lg font-extrabold text-navy shadow-sm transition hover:bg-white active:scale-90"
              aria-label="back"
            >
              ←
            </button>
            <motion.div
              initial={{ y: -30, }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }}
              className="-mb-8"
            >
              <LogoBadge />
            </motion.div>
            <div className="flex items-center gap-1.5 rounded-full bg-deep/90 py-1 pl-1 pr-3 text-sm font-extrabold text-white shadow">
              <Coin className="h-6 w-6 text-xs" />
              <motion.span
                  key={coins}
                  initial={{ y: 10, }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -10, }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  {coins}
                </motion.span>
            </div>
          </div>
        </header>

        {screen === 'home' ? (
            <motion.main
              key="home"
              initial={{ y: 16 }}
              animate={{ y: 0 }}
              
              transition={{ duration: 0.28 }}
              className="flex flex-1 flex-col px-6 pb-8 pt-12"
            >
              <h1 className="text-center font-display text-3xl font-extrabold text-deep">home</h1>

              <div className="mt-5 flex items-center justify-center gap-6">
                <div className="text-center">
                  <p className="text-2xl">🏆</p>
                  <p className="text-sm font-extrabold text-coraldeep">6/6 modules</p>
                </div>
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
                  className="hexagon grid h-28 w-28 place-items-center bg-gradient-to-br from-mint to-mintdeep shadow-lg"
                >
                  <span className="text-5xl">🙂</span>
                </motion.div>
                <div className="text-center">
                  <Coin className="h-8 w-8 text-base" />
                  <p className="text-sm font-extrabold text-mintdeep">{coins}</p>
                </div>
              </div>

              <label className="mt-6 block">
                <span className="mb-1.5 block text-center text-sm font-extrabold text-navy/70">player name</span>
                <input
                  value={name}
                  maxLength={20}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-2xl border-2 border-sky-200 bg-skypale px-4 py-3 text-center font-display text-lg font-bold text-deep outline-none transition focus:border-sky-400 focus:bg-white"
                />
              </label>

              <p className="mt-7 text-center font-display text-xl font-extrabold text-deep">buy tickets</p>
              <p className="text-center text-sm font-bold text-navy/60">100 coins each, max 2 per round</p>

              <div className="mt-4 grid grid-cols-2 gap-4">
                {[1, 2].map((count) => (
                  <motion.button
                    key={count}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setTicketCount(count)}
                    className={`relative rounded-3xl border-2 p-4 text-left transition ${
                      ticketCount === count
                        ? 'border-mintdeep bg-mint/15 shadow-[0_10px_24px_rgba(47,180,127,0.25)]'
                        : 'border-sky-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    {ticketCount === count && (
                      <motion.span
                        layoutId="ticket-check"
                        className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-mintdeep text-sm font-extrabold text-white shadow"
                      >
                        ✓
                      </motion.span>
                    )}
                    <span className="block text-3xl">{count === 1 ? '🎟️' : '🎟️🎟️'}</span>
                    <span className="mt-2 block font-display text-lg font-extrabold text-deep">
                      {count} ticket{count > 1 ? 's' : ''}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-navy/70">
                      <Coin className="h-5 w-5 text-[10px]" /> {count * 100} coins
                    </span>
                  </motion.button>
                ))}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={startGame}
                className="mt-8 w-full rounded-full bg-gradient-to-r from-mint to-mintdeep py-4 font-display text-xl font-extrabold text-white shadow-[0_12px_24px_rgba(47,180,127,0.4),inset_0_-4px_0_rgba(0,0,0,0.15)]"
              >
                purchase &amp; play
              </motion.button>
              <p className="mt-4 text-center text-sm font-bold text-navy/60">{message}</p>

              <div className="mt-7 flex flex-wrap justify-center gap-1.5">
                {PRIZES.map((prize, index) => (
                  <motion.span
                    key={prize.id}
                    initial={{ scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 + index * 0.05, type: 'spring', stiffness: 320, damping: 18 }}
                    className="rounded-full bg-skypale px-2.5 py-1 text-xs font-extrabold text-navy ring-1 ring-sky-200"
                  >
                    {prize.icon} {prize.name}
                  </motion.span>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                {[
                  ['1 · core game', 'tickets + caller'],
                  ['2 · prizes', 'pot split + claims'],
                  ['3 · room', 'host tv + reactions'],
                  ['4 · betting', 'coins + auction'],
                  ['5 · mini games', 'quiz + scratch'],
                  ['6 · summary', 'hall of shame']
                ].map(([title, note], index) => (
                  <motion.div
                    key={title}
                    initial={{ y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 + index * 0.06, type: 'spring', stiffness: 220, damping: 20 }}
                    className="rounded-2xl bg-white px-2 py-2.5 ring-1 ring-sky-100"
                  >
                    <p className="font-display text-[13px] font-extrabold leading-tight text-deep">{title}</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-tight text-navy/50">{note}</p>
                    <p className="mt-1 text-[11px] font-extrabold text-mintdeep">✓ live</p>
                  </motion.div>
                ))}
              </div>
              <p className="mt-auto pt-8 text-center text-xs font-bold text-navy/40">
                draw numbers, mark your ticket, claim before the next call
              </p>
            </motion.main>
          ) : (
            <motion.main
              key="game"
              initial={{ y: 16 }}
              animate={{ y: 0 }}
              
              transition={{ duration: 0.28 }}
              className="flex flex-1 flex-col px-5 pb-6 pt-10"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 rounded-full bg-skypale py-1 pl-1 pr-3 text-sm font-extrabold ring-1 ring-sky-200">
                  <Coin className="h-6 w-6 text-xs" /> pot {pot}
                </div>
                <p className="text-sm font-extrabold text-navy/60">{called.length} / 90 called</p>
                <button
                  type="button"
                  onClick={() => setShowBoard(true)}
                  className="rounded-full bg-mintdeep px-3.5 py-1.5 text-sm font-extrabold text-white shadow transition hover:brightness-110 active:scale-95"
                >
                  full board
                </button>
              </div>

              <div className="relative mx-auto mt-5 grid h-36 w-36 place-items-center">
                <div className={`absolute inset-0 rounded-full border-4 border-dashed border-sky-300 ${rolling ? 'animate-spin-slow' : ''}`} />
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={rolling ? 'rolling' : lastNumber || 'ready'}
                    initial={{ scale: 0.4, rotate: -18, }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    exit={{ scale: 0.5, }}
                    transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                    className={`grid h-28 w-28 place-items-center rounded-full font-display text-5xl font-extrabold text-white shadow-[0_16px_30px_rgba(11,79,113,0.35),inset_0_-8px_0_rgba(0,0,0,0.18),inset_0_8px_12px_rgba(255,255,255,0.35)] ${
                      rolling
                        ? 'animate-wiggle bg-gradient-to-br from-coral to-coraldeep'
                        : 'bg-gradient-to-br from-sky-400 to-navy'
                    }`}
                  >
                    {rolling ? rollFace || '?' : lastNumber || 'go'}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-3 flex min-h-9 items-center justify-center gap-1.5">
                {called.slice(-6).map((number) => (
                  <motion.span
                    key={number}
                    initial={{ scale: 0, y: 10 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                    className={`grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${
                      number === lastNumber
                        ? 'bg-navy text-white'
                        : 'bg-skypale text-navy ring-1 ring-sky-200'
                    }`}
                  >
                    {number}
                  </motion.span>
                ))}
                {called.length === 0 && (
                  <p className="text-sm font-bold text-navy/50">no numbers called yet</p>
                )}
              </div>

              <div className="mt-3">
                <div className="h-2.5 overflow-hidden rounded-full bg-skypale ring-1 ring-sky-100">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-mint via-sky-400 to-coral"
                    animate={{ width: `${(called.length / 90) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 90, damping: 20 }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] font-extrabold text-navy/50">
                  <span>{hits} on your tickets</span>
                  <span>{90 - called.length} numbers left</span>
                </div>
              </div>

              <div className="mt-1 grid min-h-6 place-items-center">
                  <motion.p
                    key={message}
                    initial={{ y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="text-center text-sm font-extrabold text-navy/70"
                  >
                    {message}
                  </motion.p>
              </div>

              <nav className="sticky top-2 z-10 mt-3 grid grid-cols-6 gap-1 rounded-3xl bg-white/90 p-1 shadow-[0_8px_24px_rgba(11,79,113,0.14)] ring-1 ring-sky-100 backdrop-blur" aria-label="game sections">
                {[
                  ['game', '🎟️', 'game'],
                  ['prizes', '🏆', 'prizes'],
                  ['room', '📺', 'room'],
                  ['coins', '🪙', 'coins'],
                  ['fun', '🎡', 'fun'],
                  ['summary', '📋', 'summary']
                ].map(([id, icon, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative rounded-2xl px-0.5 py-1.5 font-extrabold transition ${
                      tab === id ? 'text-white' : 'text-navy/60 hover:text-deep'
                    }`}
                  >
                    {tab === id && (
                      <motion.span
                        layoutId="tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-sky-400 to-navy"
                      />
                    )}
                    <span className="relative block text-base leading-none">{icon}</span>
                    <span className="relative mt-0.5 block text-[10px] leading-none tracking-tight">{label}</span>
                    {id === 'prizes' && readyPrizeCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -right-0.5 -top-0.5 z-10 grid h-5 w-5 place-items-center rounded-full bg-coraldeep text-[11px] font-extrabold text-white ring-2 ring-white"
                      >
                        {readyPrizeCount}
                      </motion.span>
                    )}
                  </button>
                ))}
              </nav>

              <div className={tab === 'game' ? '' : 'hidden'}>
              <div className="mt-4 space-y-5">
                {tickets.map((ticket, ticketIndex) => (
                  <motion.article
                    key={ticketIndex}
                    initial={{ y: 24, rotate: ticketIndex ? 1 : -1 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{ delay: ticketIndex * 0.15, type: 'spring', stiffness: 180, damping: 18 }}
                    className="relative rounded-2xl bg-white p-3 shadow-[0_10px_28px_rgba(11,79,113,0.14)] ring-1 ring-sky-100"
                  >
                    <div className="mb-2 flex items-center justify-between px-1">
                      <p className="text-xs font-extrabold tracking-wider text-navy/50">
                        ticket no. 00{ticketIndex + 1}
                      </p>
                      <p className="font-display text-xs font-bold italic text-sky-500">classic tambola</p>
                    </div>
                    <div className="grid grid-cols-9 gap-1">
                      {ticket.flat().map((number, cellIndex) => {
                        const marked = isMarked(number);
                        const justCalled = number === lastNumber;
                        return (
                          <motion.button
                            type="button"
                            key={cellIndex}
                            whileTap={number ? { scale: 0.88 } : undefined}
                            onClick={() => toggleMark(number)}
                            className={`relative grid aspect-[4/5] place-items-center rounded-md font-display text-[15px] font-bold transition-colors ${
                              !number
                                ? 'bg-sky-50'
                                : marked
                                  ? 'bg-gradient-to-br from-mint to-mintdeep text-white shadow-inner'
                                  : justCalled
                                    ? 'bg-gold/40 text-deep ring-2 ring-gold'
                                    : 'bg-skypale text-deep ring-1 ring-sky-200 hover:bg-sky-100'
                            }`}
                          >
                            {number || ''}
                            <AnimatePresence>
                              {marked && (
                                <motion.span
                                  initial={{ scale: 2.2, }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0, }}
                                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                                  className="pointer-events-none absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-extrabold text-mintdeep shadow ring-1 ring-mintdeep/40"
                                >
                                  ✓
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.article>
                ))}
              </div>


              <div className="mt-5 flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-100 to-yellow-50 px-4 py-3 ring-1 ring-amber-200">
                <p className="font-display font-extrabold text-amber-800">🌟 golden number</p>
                <motion.span
                  key={golden}
                  initial={{ rotateY: 90, scale: 0.6 }}
                  animate={{ rotateY: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 14 }}
                  className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 font-display text-lg font-extrabold text-white shadow"
                >
                  {golden}
                </motion.span>
              </div>

              </div>

              <div className={tab === 'prizes' ? 'mt-5' : 'hidden'}>
                <div className="mb-3 flex items-end justify-between">
                  <h2 className="font-display text-xl font-extrabold text-deep">prizes</h2>
                  <p className="text-xs font-bold text-navy/50">one mini prize per ticket, then full house</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {PRIZES.map((prize) => {
                    const won = claims[prize.id];
                    const readyTicket = tickets.findIndex((ticket, index) =>
                      prizeReady(prize.id, ticket, calledSet, golden) &&
                      (prize.id === 'fullhouse' || !ticketMiniWin[index])
                    );
                    return (
                      <motion.div
                        key={prize.id}
                        layout
                        className={`rounded-2xl p-3 ring-1 transition ${
                          won
                            ? 'bg-mint/20 ring-mintdeep/40'
                            : readyTicket >= 0
                              ? 'bg-amber-50 ring-amber-300 shadow-[0_8px_20px_rgba(255,197,61,0.35)]'
                              : 'bg-white ring-sky-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display font-extrabold text-deep">{prize.icon} {prize.name}</p>
                          <span className="flex items-center gap-1 text-xs font-extrabold text-navy/70">
                            <Coin className="h-4 w-4 text-[8px]" /> {prizeAmount(prize)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-bold leading-tight text-navy/50">{prize.hint}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {tickets.map((ticket, index) => (
                            <span key={index} className="rounded-full bg-skypale px-2 py-0.5 text-[11px] font-extrabold text-navy/70">
                              t{index + 1} {prizeProgress(prize.id, ticket, calledSet, golden)}
                            </span>
                          ))}
                        </div>
                        {won ? (
                          <p className="mt-2 text-xs font-extrabold text-mintdeep">
                            ✓ won on ticket {won.ticket + 1} at turn {won.turn}
                          </p>
                        ) : (
                          <div className="mt-2 flex gap-1.5">
                            {tickets.map((_, index) => (
                              <motion.button
                                key={index}
                                type="button"
                                whileTap={{ scale: 0.92 }}
                                onClick={() => claimPrize(prize, index)}
                                className={`flex-1 rounded-full py-1.5 text-xs font-extrabold text-white shadow transition ${
                                  readyTicket === index
                                    ? 'animate-pulse bg-gradient-to-r from-amber-400 to-coraldeep'
                                    : 'bg-deep/85 hover:bg-deep'
                                }`}
                              >
                                claim t{index + 1}
                              </motion.button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                <details className="mt-4 rounded-2xl bg-skypale px-4 py-3 ring-1 ring-sky-100">
                  <summary className="cursor-pointer font-display font-extrabold text-deep">
                    host pot split
                  </summary>
                  <p className="mt-1 text-xs font-bold text-navy/50">
                    drag to change each prize share of the {pot} coin pot. shares normalise automatically.
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {PRIZES.map((prize) => (
                      <label key={prize.id} className="flex items-center gap-3 text-sm font-extrabold text-navy/80">
                        <span className="w-28 shrink-0">{prize.icon} {prize.name}</span>
                        <input
                          type="range"
                          min="0"
                          max="50"
                          value={split[prize.id]}
                          onChange={(event) =>
                            setSplit({ ...split, [prize.id]: Number(event.target.value) })
                          }
                          className="min-w-0 flex-1 accent-emerald-500"
                        />
                        <span className="w-16 shrink-0 text-right">
                          {Math.round((split[prize.id] / splitTotal) * 100)}% · {prizeAmount(prize)}
                        </span>
                      </label>
                    ))}
                  </div>
                </details>

                {claimLog.length > 0 && (
                  <div className="mt-4 rounded-2xl bg-white px-4 py-3 ring-1 ring-sky-100">
                    <p className="font-display font-extrabold text-deep">claim log</p>
                    <ul className="mt-1.5 space-y-1 text-sm font-bold text-navy/70">
                      {claimLog.slice(0, 5).map((entry, index) => (
                        <li key={index}>turn {entry.turn}: {entry.text}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs font-extrabold text-coraldeep">bogeys: {bogeys} (minus 20 coins each)</p>
                  </div>
                )}
              </div>


              <div className={tab === 'room' ? '' : 'hidden'}>
              <RoomPanel
                view={view}
                setView={setView}
                called={called}
                lastNumber={lastNumber}
                hits={hits}
                onCoins={(amount) => setCoins((value) => value + amount)}
                setMessage={setMessage}
              />
              </div>


              <div className={tab === 'coins' ? '' : 'hidden'}>
              <CoinsPanel
                coins={coins}
                setCoins={setCoins}
                called={called}
                sideBet={sideBet}
                setSideBet={setSideBet}
                owned={owned}
                setOwned={setOwned}
                setMessage={setMessage}
                fullHouseReady={fullHouseReady}
              />
              </div>


              <div className={tab === 'fun' ? '' : 'hidden'}>
              <MiniGamesPanel
                calledCount={called.length}
                onCoins={(amount) => setCoins((value) => value + amount)}
                setMessage={setMessage}
                gameOver={Boolean(claims.fullhouse) || called.length >= 90}
              />
              </div>


              <div className={tab === 'summary' ? '' : 'hidden'}>
              <SummaryPanel
                name={name.trim().toLowerCase()}
                coins={coins}
                pot={pot}
                claims={claims}
                bogeys={bogeys}
                claimLog={claimLog}
                hits={hits}
                calledCount={called.length}
                gameOver={Boolean(claims.fullhouse) || called.length >= 90}
                onPlayAgain={resetGame}
              />
              </div>

              <div className="sticky bottom-0 z-10 -mx-5 mt-6 border-t border-sky-100 bg-white/90 px-5 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)] pt-3 backdrop-blur">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={lastFive}
                    onClick={() => setAutoMark(!autoMark)}
                    className={`shrink-0 rounded-full px-3 py-2.5 text-xs font-extrabold ring-2 transition active:scale-95 disabled:opacity-40 ${
                      autoMarkOn ? 'bg-mint/20 text-mintdeep ring-mintdeep/50' : 'bg-white text-navy/60 ring-sky-200'
                    }`}
                    aria-pressed={autoMarkOn}
                  >
                    {lastFive ? 'tap mark' : autoMarkOn ? '✓ auto-mark' : 'auto-mark'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoDraw(!autoDraw)}
                    disabled={!remaining.length || Boolean(claims.fullhouse)}
                    className={`shrink-0 rounded-full px-3 py-2.5 text-xs font-extrabold ring-2 transition active:scale-95 disabled:opacity-40 ${
                      autoDraw ? 'bg-amber-100 text-amber-700 ring-amber-400' : 'bg-white text-navy/60 ring-sky-200'
                    }`}
                    aria-pressed={autoDraw}
                  >
                    {autoDraw ? '⏸' : '▶ auto'}
                  </button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={drawNumber}
                    disabled={!remaining.length || rolling}
                    className="min-w-0 flex-1 rounded-full bg-gradient-to-r from-coral to-coraldeep py-3.5 font-display text-lg font-extrabold text-white shadow-[0_12px_24px_rgba(242,109,79,0.4),inset_0_-4px_0_rgba(0,0,0,0.15)] disabled:opacity-50"
                  >
                    {rolling ? 'drawing...' : remaining.length ? 'draw number' : 'all called'}
                  </motion.button>
                </div>
                <button
                  type="button"
                  onClick={resetGame}
                  className="mt-2 w-full py-1 text-center text-xs font-extrabold text-navy/45 transition hover:text-coraldeep"
                >
                  end game
                </button>
              </div>
            </motion.main>
          )}

        <AnimatePresence>
          {showBoard && (
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ opacity: 1 }}
              exit={{ scale: 0.96 }}
              className="fixed inset-0 z-20 grid place-items-center bg-deep/50 p-5 backdrop-blur-sm"
              onClick={() => setShowBoard(false)}
            >
              <motion.div
                initial={{ scale: 0.8, y: 30 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.85, y: 20, }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="w-full max-w-[380px] rounded-[1.75rem] bg-white p-5 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-extrabold text-deep">full board</h2>
                  <button
                    type="button"
                    onClick={() => setShowBoard(false)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-coral/20 font-extrabold text-coraldeep transition hover:bg-coral/40 active:scale-90"
                    aria-label="close board"
                  >
                    ✕
                  </button>
                </div>
                <div className="grid grid-cols-10 gap-1.5">
                  {range(1, 90).map((number, index) => (
                    <motion.span
                      key={number}
                      initial={{ scale: 0.4 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.004, type: 'spring', stiffness: 420, damping: 22 }}
                      className={`grid aspect-square place-items-center rounded-full text-[11px] font-extrabold ${
                        calledSet.has(number)
                          ? number === lastNumber
                            ? 'bg-coraldeep text-white'
                            : 'bg-navy text-white'
                          : 'bg-skypale text-navy/40 ring-1 ring-sky-100'
                      }`}
                    >
                      {number}
                    </motion.span>
                  ))}
                </div>
                <p className="mt-4 text-center text-sm font-bold text-navy/60">
                  {called.length} of 90 numbers called
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
