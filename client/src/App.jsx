import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { io } from 'socket.io-client';
import ScratchTicket from './components/ScratchTicket.jsx';

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (window.location.port === '5173' ? 'http://localhost:4000' : window.location.origin);

const DIVIDENDS = [
  { id: 'early5', name: 'early 5', icon: '✋', hint: 'any 5 numbers' },
  { id: 'corners', name: 'four corners', icon: '🔲', hint: 'all 4 corners' },
  { id: 'star', name: 'star', icon: '⭐', hint: 'corners + centre' },
  { id: 'breakfast', name: 'breakfast', icon: '🍳', hint: 'columns 1-3 band' },
  { id: 'lunch', name: 'lunch', icon: '🍛', hint: 'columns 4-6 band' },
  { id: 'dinner', name: 'dinner', icon: '🍽️', hint: 'columns 7-9 band' },
  { id: 'golden', name: 'golden number', icon: '🌟', hint: 'golden number called on your ticket' },
  { id: 'fullhouse', name: 'full house', icon: '🏠', hint: 'all 15 numbers' }
];
const AVATARS = ['🙂', '😎', '🦊', '🐼', '🦁', '🐸', '🦄', '🐙'];
const eventId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function Coin({ className = 'h-5 w-5 text-[10px]' }) {
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-200 via-gold to-amber-500 font-display font-extrabold text-amber-800 ring-2 ring-amber-300 ${className}`}>c</span>
  );
}

function beep(freq, delay = 0, length = 0.25) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + length);
  } catch { /* optional */ }
}

export default function App() {
  const pathMatch = window.location.pathname.match(/^\/(host|play)\/([A-Za-z]{4})/);
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState(null);
  const [name, setName] = useState(localStorage.getItem('tambola-name') || 'rahul');
  const [avatar, setAvatar] = useState('🙂');
  const [birthday, setBirthday] = useState(false);
  const [joinCode, setJoinCode] = useState(pathMatch?.[2]?.toUpperCase() || '');
  const [view, setView] = useState(pathMatch?.[1] === 'host' ? 'host tv' : 'player');
  const [tab, setTab] = useState('game');
  const [toast, setToast] = useState('');
  const [callout, setCallout] = useState('');
  const [rolling, setRolling] = useState(false);
  const [floaters, setFloaters] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [scratchOn, setScratchOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [ticketCount, setTicketCount] = useState(2);
  const [auctionNumber, setAuctionNumber] = useState('');
  const [tuneGuess, setTuneGuess] = useState('');
  const [slotFaces, setSlotFaces] = useState(['🍒', '🍋', '🔔']);
  const prevCalled = useRef(0);

  useEffect(() => {
    const s = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    setSocket(s);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('room:joined', ({ code, playerToken }) => {
      localStorage.setItem(`tambola-token-${code}`, playerToken);
      window.history.replaceState(null, '', `/play/${code}`);
    });
    s.on('room:sync', (snapshot) => setRoom(snapshot));
    s.on('room:error', ({ message }) => setToast(message));
    s.on('game:drawn', ({ number, callout: text }) => {
      setRolling(true);
      setCallout(text);
      setTimeout(() => setRolling(false), 650);
      if (voiceOn && window.speechSynthesis) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      }
      void number;
    });
    s.on('reaction:float', ({ emoji }) => {
      const id = Date.now() + Math.random();
      setFloaters((list) => [...list.slice(-14), { id, emoji, x: 6 + Math.random() * 88 }]);
      setTimeout(() => setFloaters((list) => list.filter((f) => f.id !== id)), 2600);
    });
    s.on('sound:play', ({ clipId }) => {
      const notes = { cheer: [523, 659, 784], drum: [196, 196, 262], bell: [1318], gasp: [880] }[clipId] || [523];
      notes.forEach((n, i) => beep(n, i * 0.15, 0.3));
    });
    s.on('tune:play', ({ notes }) => notes.forEach((n, i) => beep(n, i * 0.32, 0.3)));
    s.on('slot:result', ({ result, prize }) => {
      setSlotFaces(result);
      setToast(`slots paid ${prize} coins`);
    });
    s.on('party:result', ({ prize }) => setToast(prize ? `after-party spin +${prize} coins` : 'after-party spin: no prize'));
    s.on('room:cheer', () => confetti({ particleCount: 90, spread: 80, origin: { y: 0.35 } }));
    s.on('room:announce', (announcement) => {
      setAnnouncements((list) => [...list.slice(-2), announcement]);
      if (announcement.amount > 0) {
        confetti({
          particleCount: announcement.amount >= 100 ? 160 : 70,
          spread: 85, origin: { y: 0.3 },
          colors: ['#63d6a4', '#ff8a70', '#38bdf8', '#ffc53d']
        });
      }
      setTimeout(() => {
        setAnnouncements((list) => list.filter((a) => a.id !== announcement.id));
      }, 4600);
    });
    return () => s.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (room && room.called.length > prevCalled.current) {
      const last = room.called.at(-1);
      if (room.you?.tickets?.flat(2).includes(last)) {
        confetti({ particleCount: 45, spread: 60, startVelocity: 26, origin: { y: 0.35 } });
      }
    }
    if (room) prevCalled.current = room.called.length;
  }, [room]);

  const emit = (event, payload = {}) => socket?.emit(event, payload);
  const calledSet = useMemo(() => new Set(room?.called || []), [room]);
  const lastNumber = room?.called.at(-1);
  const you = room?.you;
  const isHost = you?.isHost;
  const autoMark = room ? room.autoMark && !room.autoMarkLocked : true;
  const splitTotal = room ? Object.values(room.split).reduce((a, b) => a + b, 0) || 1 : 1;
  const prizeAmount = (id) => (room ? Math.round((room.pot * room.split[id]) / splitTotal) : 0);

  function createRoom() {
    localStorage.setItem('tambola-name', name);
    emit('room:create', { name, avatar, birthday });
  }
  function joinRoom() {
    localStorage.setItem('tambola-name', name);
    const code = joinCode.trim().toUpperCase();
    emit('room:join', {
      code, name, avatar, birthday,
      playerToken: localStorage.getItem(`tambola-token-${code}`) || undefined
    });
  }

  const shell = (children) => (
    <div className="relative min-h-dvh font-body text-navy">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-32 top-24 h-96 w-96 rounded-full bg-skysoft/60 blur-3xl" />
        <div className="absolute -right-24 bottom-10 h-[28rem] w-[28rem] rounded-full bg-skysoft/50 blur-3xl" />
        {['7', '42', '90', '16'].map((n, i) => (
          <span key={n} className="animate-floaty absolute hidden font-display text-7xl font-extrabold text-sky-300/40 md:block"
            style={{ left: `${4 + i * 26}%`, top: i % 2 ? '72%' : '10%', animationDelay: `${i * 0.7}s` }}>{n}</span>
        ))}
      </div>
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        <AnimatePresence>
          {floaters.map((f) => (
            <motion.span key={f.id} initial={{ y: '105vh', opacity: 0, scale: 0.7 }}
              animate={{ y: '-10vh', opacity: 1, scale: 1.3 }} exit={{ opacity: 0 }}
              transition={{ duration: 2.5, ease: 'easeOut' }}
              className="absolute text-4xl" style={{ left: `${f.x}%` }}>{f.emoji}</motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[560px] flex-col overflow-hidden bg-white/85 shadow-[0_24px_70px_rgba(11,79,113,0.28)] backdrop-blur sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:ring-1 sm:ring-sky-200">
        <header className="relative bg-gradient-to-r from-sky-300 via-skysoft to-sky-300 px-5 pb-5 pt-4">
          <div className="flex items-start justify-between">
            <span className={`rounded-full px-3 py-1 text-xs font-extrabold text-white ${connected ? 'bg-mintdeep' : 'bg-coraldeep'}`}>
              {connected ? '● live' : '○ connecting'}
            </span>
            <motion.div initial={{ y: -26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="-mb-8">
              <div className="hexagon grid h-20 w-32 place-items-center bg-white shadow-md">
                <div className="text-center leading-none">
                  <p className="font-display text-sm font-semibold italic text-sky-500">classic</p>
                  <p className="font-display text-xl font-extrabold tracking-wide text-[#6b3f22]">tambola</p>
                  <p className="mt-0.5 flex justify-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-coral" />
                    <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  </p>
                </div>
              </div>
            </motion.div>
            <div className="flex items-center gap-1.5 rounded-full bg-deep/90 py-1 pl-1 pr-3 text-sm font-extrabold text-white shadow">
              <Coin className="h-6 w-6 text-xs" /> {you?.wallet ?? 500}
            </div>
          </div>
        </header>

        <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4">
          <AnimatePresence>
            {announcements.map((a) => (
              <motion.div
                key={a.id}
                layout
                initial={{ y: -90, scale: 0.8, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ y: -70, scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className={`w-[min(94vw,460px)] rounded-3xl px-5 py-3.5 text-center shadow-2xl ring-2 ${
                  a.amount > 0
                    ? 'bg-gradient-to-r from-mintdeep via-emerald-500 to-teal-500 text-white ring-emerald-200'
                    : a.amount < 0
                      ? 'bg-gradient-to-r from-coraldeep to-rose-500 text-white ring-rose-200'
                      : 'bg-deep text-white ring-sky-300'
                }`}
              >
                <p className="font-display text-xl font-extrabold leading-tight">
                  {a.icon} {a.title}
                </p>
                <p className="text-sm font-bold text-white/90">{a.text}</p>
                {a.amount !== 0 && (
                  <motion.p
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 13, delay: 0.12 }}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 font-display text-lg font-extrabold"
                  >
                    <Coin className="h-5 w-5 text-[10px]" />
                    {a.amount > 0 ? `+${a.amount}` : a.amount} coins
                  </motion.p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {children}
        <AnimatePresence>
          {toast && (
            <motion.p initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              className="fixed bottom-24 left-1/2 z-50 w-[min(92vw,440px)] -translate-x-1/2 rounded-2xl bg-deep px-4 py-3 text-center text-sm font-extrabold text-white shadow-2xl">
              {toast}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  if (!room) {
    return shell(
      <motion.main initial={{ opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}
        className="flex flex-1 flex-col px-6 pb-8 pt-12">
        <h1 className="text-center font-display text-3xl font-extrabold text-deep">play with friends</h1>
        <p className="mt-1 text-center text-sm font-bold text-navy/60">
          10 to 15 players, one room code, 500 coins each. no signup.
        </p>
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.6 }}
          className="hexagon mx-auto mt-5 grid h-24 w-24 place-items-center bg-gradient-to-br from-mint to-mintdeep text-5xl shadow-lg">
          {avatar}
        </motion.div>
        <div className="mt-3 flex justify-center gap-1.5">
          {AVATARS.map((a) => (
            <button key={a} type="button" onClick={() => setAvatar(a)}
              className={`grid h-10 w-10 place-items-center rounded-full text-xl transition ${avatar === a ? 'bg-mint/30 ring-2 ring-mintdeep scale-110' : 'bg-skypale hover:bg-sky-100'}`}>{a}</button>
          ))}
        </div>
        <label className="mt-5 block">
          <span className="mb-1.5 block text-center text-sm font-extrabold text-navy/70">player name</span>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl border-2 border-sky-200 bg-skypale px-4 py-3 text-center font-display text-lg font-bold text-deep outline-none transition focus:border-sky-400 focus:bg-white" />
        </label>
        <button type="button" onClick={() => setBirthday(!birthday)}
          className={`mx-auto mt-3 rounded-full px-4 py-2 text-sm font-extrabold transition ${birthday ? 'bg-pink-500 text-white shadow' : 'bg-pink-50 text-pink-600 ring-2 ring-pink-200'}`}>
          🎂 birthday today {birthday ? '✓' : ''}
        </button>
        <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={createRoom} disabled={!connected}
          className="mt-6 w-full rounded-full bg-gradient-to-r from-mint to-mintdeep py-4 font-display text-xl font-extrabold text-white shadow-[0_12px_24px_rgba(47,180,127,0.4)] disabled:opacity-50">
          create room
        </motion.button>
        <div className="my-5 flex items-center gap-3 text-xs font-extrabold text-navy/40">
          <span className="h-px flex-1 bg-sky-200" /> or join with a code <span className="h-px flex-1 bg-sky-200" />
        </div>
        <div className="flex gap-2">
          <input value={joinCode} maxLength={4} onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="ABCD"
            className="min-w-0 flex-1 rounded-2xl border-2 border-sky-200 bg-skypale px-4 py-3 text-center font-display text-xl font-extrabold tracking-[0.4em] text-deep outline-none focus:border-sky-400 focus:bg-white" />
          <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={joinRoom} disabled={!connected || joinCode.length !== 4}
            className="rounded-2xl bg-gradient-to-r from-coral to-coraldeep px-6 font-display text-lg font-extrabold text-white shadow disabled:opacity-50">
            join
          </motion.button>
        </div>
        {!connected && <p className="mt-4 text-center text-sm font-bold text-coraldeep">connecting to game server…</p>}
      </motion.main>
    );
  }

  const tabs = [
    ['game', '🎟️ game'], ['prizes', '🏆 prizes'], ['room', '🎉 room'],
    ['coins', '🪙 coins'], ['fun', '🎡 fun'], ['summary', '📋 summary']
  ];
  const readyCount = DIVIDENDS.filter((d) => !room.claims[d.id]).length;

  return shell(
    <>
      <main className="flex flex-1 flex-col px-5 pb-40 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => navigator.clipboard?.writeText(room.code)}
            className="rounded-full bg-deep px-4 py-1.5 font-display font-extrabold tracking-[0.3em] text-white shadow">
            {room.code} ⧉
          </button>
          <p className="text-sm font-extrabold text-navy/60">{room.players.length}/15 players · {room.phase}</p>
          <span className="flex items-center gap-1.5 rounded-full bg-skypale py-1 pl-1 pr-3 text-sm font-extrabold ring-1 ring-sky-200">
            <Coin className="h-6 w-6 text-xs" /> pot {room.pot}
          </span>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {room.players.map((p) => (
            <div key={p.id} className={`flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-3 ring-1 ${p.connected ? 'bg-white ring-sky-100' : 'bg-slate-100 opacity-50 ring-slate-200'}`}>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-skypale text-lg">{p.emotion}</span>
              <span className="text-sm font-extrabold text-deep">{p.avatar} {p.name}{p.isHost ? ' 👑' : ''}{p.birthday ? ' 🎂' : ''}</span>
              <span className="text-xs font-bold text-navy/50">{p.wallet}c · {p.ticketCount}🎟️</span>
            </div>
          ))}
        </div>

        {room.phase === 'lobby' && (
          <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-3xl bg-white p-4 shadow ring-1 ring-sky-100">
            <h2 className="font-display text-xl font-extrabold text-deep">lobby</h2>
            <p className="text-sm font-bold text-navy/60">share code {room.code}. buy 1 or 2 tickets at 100 coins each.</p>
            {you.tickets.length < 2 && (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {[1, 2].filter((c) => you.tickets.length + c <= 2).map((c) => (
                    <button key={c} type="button" onClick={() => setTicketCount(c)}
                      className={`rounded-3xl border-2 p-4 text-left transition ${ticketCount === c ? 'border-mintdeep bg-mint/15' : 'border-sky-200 bg-white'}`}>
                      <span className="text-2xl">{c === 1 ? '🎟️' : '🎟️🎟️'}</span>
                      <span className="block font-display text-lg font-extrabold text-deep">{c} ticket{c > 1 ? 's' : ''}</span>
                      <span className="text-sm font-bold text-navy/60">{c * 100} coins</span>
                    </button>
                  ))}
                </div>
                <motion.button type="button" whileTap={{ scale: 0.96 }}
                  onClick={() => emit('ticket:buy', { count: ticketCount, clientEventId: eventId() })}
                  className="mt-3 w-full rounded-full bg-gradient-to-r from-mint to-mintdeep py-3.5 font-display text-lg font-extrabold text-white shadow">
                  buy tickets
                </motion.button>
              </>
            )}
            <label className="mt-3 flex items-center justify-between rounded-2xl bg-skypale px-4 py-3">
              <span className="font-display font-extrabold text-deep">🪙 scratch-card coating on tickets</span>
              <input type="checkbox" checked={scratchOn} onChange={(e) => setScratchOn(e.target.checked)} className="h-5 w-5 accent-emerald-500" />
            </label>
            {isHost ? (
              <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={() => emit('game:start')}
                className="mt-3 w-full rounded-full bg-gradient-to-r from-coral to-coraldeep py-4 font-display text-xl font-extrabold text-white shadow">
                start game
              </motion.button>
            ) : (
              <p className="mt-3 text-center text-sm font-extrabold text-navy/55">waiting for host to start…</p>
            )}
          </motion.section>
        )}

        {room.phase !== 'lobby' && (
          <>
            <div className="relative mx-auto mt-4 grid h-36 w-36 place-items-center">
              <div className={`absolute inset-0 rounded-full border-4 border-dashed border-sky-300 ${rolling ? 'animate-spin-slow' : ''}`} />
              <AnimatePresence mode="popLayout">
                <motion.div key={rolling ? 'rolling' : lastNumber || 'go'}
                  initial={{ scale: 0.4, rotate: -16, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                  className={`grid h-28 w-28 place-items-center rounded-full font-display text-5xl font-extrabold text-white shadow-[0_16px_30px_rgba(11,79,113,0.35),inset_0_-8px_0_rgba(0,0,0,0.18)] ${rolling ? 'animate-wiggle bg-gradient-to-br from-coral to-coraldeep' : 'bg-gradient-to-br from-sky-400 to-navy'}`}>
                  {rolling ? '?' : lastNumber || 'go'}
                </motion.div>
              </AnimatePresence>
            </div>
            <p className="mt-1 text-center font-display font-extrabold text-deep">{callout || `${room.called.length} of 90 called`}</p>
            <div className="mx-auto mt-2 h-2.5 w-full max-w-sm overflow-hidden rounded-full bg-sky-100">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-mint to-sky-400"
                animate={{ width: `${(room.called.length / 90) * 100}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
            </div>
            <div className="mt-2 flex min-h-9 items-center justify-center gap-1.5">
              {room.called.slice(-5).map((n) => (
                <motion.span key={n} initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className={`grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${n === lastNumber ? 'bg-navy text-white' : 'bg-skypale ring-1 ring-sky-200'}`}>{n}</motion.span>
              ))}
              <span className="ml-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200">
                🌟 golden {room.golden}
              </span>
            </div>
          </>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}>
            {tab === 'game' && (
              <div className="mt-4 space-y-5">
                {you.tickets.length === 0 && room.phase !== 'lobby' && (
                  <p className="rounded-2xl bg-skypale p-4 text-center font-bold text-navy/60">no tickets. you are spectating, use the betting wall.</p>
                )}
                {you.tickets.map((ticket, index) => (
                  <ScratchTicket key={index} ticket={ticket} index={index} calledSet={calledSet}
                    marks={you.marks} autoMark={autoMark} scratchOn={scratchOn} golden={room.golden}
                    onMark={(number) => emit('ticket:mark', { number })} />
                ))}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-skypale px-4 py-3 ring-1 ring-sky-100">
                  <p className="font-display font-extrabold text-deep">
                    auto-mark {room.autoMarkLocked ? 'locked off, last 5 turns' : autoMark ? 'on' : 'off'}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setScratchOn(!scratchOn)}
                      className="rounded-full bg-white px-3 py-1.5 text-sm font-extrabold ring-2 ring-sky-200">
                      scratch {scratchOn ? 'on' : 'off'}
                    </button>
                    <button type="button" onClick={() => setVoiceOn(!voiceOn)}
                      className="rounded-full bg-white px-3 py-1.5 text-sm font-extrabold ring-2 ring-sky-200">
                      voice {voiceOn ? 'on' : 'off'}
                    </button>
                    {isHost && !room.autoMarkLocked && (
                      <button type="button" onClick={() => emit('room:config', { autoMark: !room.autoMark })}
                        className="rounded-full bg-deep px-3 py-1.5 text-sm font-extrabold text-white">
                        host toggle
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'prizes' && (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {DIVIDENDS.map((d) => {
                  const won = room.claims[d.id];
                  const winnerNames = won?.winners.map((id) => room.players.find((p) => p.id === id)?.name).join(', ');
                  return (
                    <div key={d.id} className={`rounded-2xl p-3 ring-1 ${won ? 'bg-mint/20 ring-mintdeep/40' : 'bg-white ring-sky-100'}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-display font-extrabold text-deep">{d.icon} {d.name}</p>
                        <span className="flex items-center gap-1 text-xs font-extrabold"><Coin className="h-4 w-4 text-[8px]" />{prizeAmount(d.id)}</span>
                      </div>
                      <p className="text-[11px] font-bold text-navy/50">{d.hint}</p>
                      {won ? (
                        <p className="mt-2 text-xs font-extrabold text-mintdeep">✓ {winnerNames} · turn {won.turn}</p>
                      ) : (
                        <div className="mt-2 flex gap-1.5">
                          {you.tickets.map((_, index) => (
                            <motion.button key={index} type="button" whileTap={{ scale: 0.92 }}
                              onClick={() => emit('claim:submit', { dividendId: d.id, ticketIndex: index, clientEventId: eventId() })}
                              className="flex-1 rounded-full bg-deep/90 py-1.5 text-xs font-extrabold text-white">
                              claim t{index + 1}
                            </motion.button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {isHost && room.phase === 'lobby' && (
                  <div className="col-span-2 rounded-2xl bg-skypale p-3">
                    <p className="font-display font-extrabold text-deep">host pot split</p>
                    {DIVIDENDS.map((d) => (
                      <label key={d.id} className="mt-2 flex items-center gap-3 text-sm font-extrabold">
                        <span className="w-28">{d.icon} {d.name}</span>
                        <input type="range" min="0" max="50" value={room.split[d.id]}
                          onChange={(e) => emit('room:config', { split: { [d.id]: Number(e.target.value) } })}
                          className="min-w-0 flex-1 accent-emerald-500" />
                        <span className="w-14 text-right">{Math.round((room.split[d.id] / splitTotal) * 100)}%</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'room' && (
              <section className="mt-4 rounded-3xl bg-white p-4 shadow ring-1 ring-sky-100">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-extrabold text-deep">room</h2>
                  <div className="flex rounded-full bg-skypale p-1">
                    {['player', 'host tv'].map((option) => (
                      <button key={option} type="button" onClick={() => setView(option)}
                        className={`relative rounded-full px-3.5 py-1.5 text-sm font-extrabold ${view === option ? 'text-white' : 'text-navy/60'}`}>
                        {view === option && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-deep" />}
                        <span className="relative">{option}</span>
                      </button>
                    ))}
                  </div>
                </div>
                {view === 'host tv' && (
                  <div className="mt-3 rounded-2xl bg-deep p-4 text-white">
                    <p className="text-center font-display text-6xl font-extrabold text-gold">{lastNumber || '—'}</p>
                    <p className="text-center text-sm font-bold text-white/70">pot {room.pot} · {readyCount} prizes left</p>
                    <div className="mt-3 grid grid-cols-10 gap-1">
                      {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => (
                        <span key={n} className={`grid aspect-square place-items-center rounded-full text-[10px] font-extrabold ${calledSet.has(n) ? (n === lastNumber ? 'bg-coraldeep text-white' : 'bg-sky-400 text-deep') : 'bg-white/10 text-white/40'}`}>{n}</span>
                      ))}
                    </div>
                  </div>
                )}
                <p className="mt-4 text-sm font-extrabold text-navy/70">live reactions</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {['😂', '🔥', '😱', '👏', '💃', '🍀'].map((emoji) => (
                    <motion.button key={emoji} type="button" whileTap={{ scale: 0.85 }}
                      onClick={() => emit('reaction:send', { emoji })}
                      className="grid h-11 w-11 place-items-center rounded-full bg-skypale text-xl ring-1 ring-sky-100">{emoji}</motion.button>
                  ))}
                </div>
                <p className="mt-4 text-sm font-extrabold text-navy/70">soundboard</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {[['🥁 drum', 'drum'], ['🎉 cheer', 'cheer'], ['😮 gasp', 'gasp'], ['🔔 bell', 'bell']].map(([label, clipId]) => (
                    <button key={clipId} type="button" onClick={() => emit('sound:play', { clipId })}
                      className="rounded-full bg-white px-3.5 py-2 text-sm font-extrabold ring-2 ring-sky-200">{label}</button>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl bg-skypale p-3">
                  <p className="font-display font-extrabold text-deep">temperature check</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => emit('temp:vote', { vote: 'hot' })}
                      className="flex-1 rounded-full bg-coral py-2 font-extrabold text-white">🔥 hot {room.temp.hot}</button>
                    <button type="button" onClick={() => emit('temp:vote', { vote: 'cold' })}
                      className="flex-1 rounded-full bg-sky-400 py-2 font-extrabold text-white">🧊 cold {room.temp.cold}</button>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-white p-3 ring-1 ring-sky-100">
                  <p className="font-display font-extrabold text-deep">room log</p>
                  <ul className="mt-1 space-y-1 text-sm font-bold text-navy/65">
                    {room.log.slice(-8).reverse().map((entry, i) => <li key={i}>turn {entry.turn}: {entry.text}</li>)}
                  </ul>
                </div>
              </section>
            )}

            {tab === 'coins' && (
              <section className="mt-4 rounded-3xl bg-white p-4 shadow ring-1 ring-sky-100">
                <h2 className="font-display text-xl font-extrabold text-deep">betting &amp; coins</h2>
                <p className="text-xs font-bold text-navy/50">server validated · wallet capped at 1000</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-skypale p-3">
                    <p className="font-display font-extrabold text-deep">side bet predictor</p>
                    <p className="text-xs font-bold text-navy/55">20 coins, next number odd or even</p>
                    <div className="mt-2 flex gap-2">
                      {['odd', 'even'].map((choice) => (
                        <button key={choice} type="button" disabled={Boolean(you.sideBet)}
                          onClick={() => emit('bet:side', { choice, clientEventId: eventId() })}
                          className={`flex-1 rounded-full py-2 font-extrabold text-white disabled:opacity-50 ${you.sideBet === choice ? 'bg-amber-500' : 'bg-deep'}`}>{choice}</button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-skypale p-3">
                    <p className="font-display font-extrabold text-deep">number auction</p>
                    <p className="text-xs font-bold text-navy/55">own a number, earn 5 coins when others mark it</p>
                    <div className="mt-2 flex gap-1.5">
                      <input value={auctionNumber} onChange={(e) => setAuctionNumber(e.target.value.replace(/\D/g, '').slice(0, 2))}
                        placeholder="no." className="w-16 rounded-full border-2 border-sky-200 bg-white px-3 py-1.5 text-center font-extrabold outline-none" />
                      <button type="button"
                        onClick={() => emit('auction:bid', { number: Number(auctionNumber), bid: 30, clientEventId: eventId() })}
                        className="rounded-full bg-deep px-4 py-1.5 font-extrabold text-white">bid 30</button>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-navy/55">
                      owned: {Object.entries(room.ownedNumbers).map(([n, id]) => `${n} by ${room.players.find((p) => p.id === id)?.name}`).join(', ') || 'none yet'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-skypale p-3">
                    <p className="font-display font-extrabold text-deep">live betting wall</p>
                    <p className="text-xs font-bold text-navy/55">10 coins on full house winner, closes at last 20</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {room.players.map((p) => (
                        <button key={p.id} type="button" disabled={Boolean(you.wallBet) || room.called.length >= 70}
                          onClick={() => emit('bet:wall', { targetId: p.id, clientEventId: eventId() })}
                          className={`rounded-full px-3 py-1.5 text-sm font-extrabold disabled:opacity-50 ${you.wallBet === p.id ? 'bg-amber-500 text-white' : 'bg-white ring-2 ring-sky-200'}`}>
                          {p.avatar} {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 p-3 ring-1 ring-amber-100">
                    <p className="font-display font-extrabold text-deep">slot machine refill</p>
                    <p className="text-xs font-bold text-navy/55">one free spin per round, cap 1000</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex gap-1.5">
                        {slotFaces.map((face, i) => (
                          <span key={i} className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl shadow ring-1 ring-amber-200">{face}</span>
                        ))}
                      </div>
                      <button type="button" disabled={you.slotUsed}
                        onClick={() => emit('slot:spin', { clientEventId: eventId() })}
                        className="rounded-full bg-gradient-to-r from-amber-400 to-coraldeep px-4 py-2.5 font-display font-extrabold text-white shadow disabled:opacity-40">
                        {you.slotUsed ? 'used' : 'spin'}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {tab === 'fun' && (
              <section className="mt-4 rounded-3xl bg-white p-4 shadow ring-1 ring-sky-100">
                <h2 className="font-display text-xl font-extrabold text-deep">mini games &amp; bonuses</h2>
                <div className="mt-3 space-y-3">
                  <div className="rounded-2xl bg-skypale p-3">
                    <p className="font-display font-extrabold text-deep">🎵 name that tune</p>
                    {room.tune ? (
                      <div className="mt-2 flex gap-1.5">
                        <input value={tuneGuess} onChange={(e) => setTuneGuess(e.target.value)} placeholder="song name"
                          className="min-w-0 flex-1 rounded-full border-2 border-sky-200 bg-white px-3 py-2 font-bold outline-none" />
                        <button type="button" onClick={() => emit('tune:guess', { title: tuneGuess })}
                          className="rounded-full bg-deep px-4 py-2 font-extrabold text-white">guess</button>
                      </div>
                    ) : <p className="text-sm font-bold text-navy/55">a tune plays on some draws. first correct title wins 25 coins.</p>}
                  </div>
                  <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 p-3 ring-1 ring-violet-100">
                    <p className="font-display font-extrabold text-deep">🎡 after-party spin</p>
                    <button type="button" disabled={room.phase !== 'ended' || you.partySpun}
                      onClick={() => emit('party:spin', { clientEventId: eventId() })}
                      className="mt-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2 font-extrabold text-white shadow disabled:opacity-40">
                      {you.partySpun ? 'spun ✓' : room.phase === 'ended' ? 'spin' : 'unlocks at game end'}
                    </button>
                  </div>
                  <p className="rounded-2xl bg-skypale p-3 text-sm font-bold text-navy/65">
                    quiz intermission pops up every 12 calls. birthday players earn 10 coins when their ticket number lands. scratch coating is on your main tickets in the game tab.
                  </p>
                </div>
              </section>
            )}

            {tab === 'summary' && (
              <section className="mt-4 rounded-3xl bg-white p-4 shadow ring-1 ring-sky-100">
                <h2 className="font-display text-xl font-extrabold text-deep">summary</h2>
                {room.summary ? (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {[['🍀 luckiest player', room.summary.luckiest], ['⚡ fastest finger', room.summary.fastestFinger],
                      ['💸 biggest spender', room.summary.biggestSpender], ['🙈 most bogeys', room.summary.mostBogeys]].map(([title, winner]) => (
                      <div key={title} className="rounded-2xl bg-skypale p-3">
                        <p className="text-xs font-extrabold text-navy/50">{title}</p>
                        <p className="font-display text-lg font-extrabold text-deep">{winner ? `${winner.avatar} ${winner.name}` : '—'}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="mt-2 text-sm font-bold text-navy/55">summary cards appear when the game ends.</p>}
                <div className="mt-4 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 p-3 ring-1 ring-slate-200">
                  <p className="font-display font-extrabold text-deep">🏆 hall of shame</p>
                  {room.hallOfShame.length ? (
                    <ul className="mt-1 space-y-1 text-sm font-bold text-navy/70">
                      {room.hallOfShame.map((entry, i) => <li key={i}>turn {entry.turn}: {entry.text}</li>)}
                    </ul>
                  ) : <p className="mt-1 text-sm font-bold text-navy/55">empty. bogeys land here permanently.</p>}
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {room.chain && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 grid place-items-center bg-deep/55 p-5 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.82, y: 36 }} animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
              className="w-full max-w-[380px] rounded-[1.75rem] bg-white p-5 text-center shadow-2xl">
              <p className="text-5xl">⚡</p>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-deep">chain reaction</h3>
              <p className="text-sm font-bold text-navy/60">
                {room.chain.players.map((id) => room.players.find((p) => p.id === id)?.name).join(' and ')} claimed {room.chain.dividendId} in the same window.
              </p>
              {isHost ? (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[['🪙 flip', 'flip'], ['✂️ rps', 'rps'], ['🤝 split', 'split']].map(([label, method]) => (
                    <button key={method} type="button" onClick={() => emit('chain:settle', { method })}
                      className="rounded-full bg-deep py-2.5 font-extrabold text-white">{label}</button>
                  ))}
                </div>
              ) : <p className="mt-3 text-sm font-extrabold text-navy/55">host is settling the tie…</p>}
            </motion.div>
          </motion.div>
        )}
        {room.quiz && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 grid place-items-center bg-deep/55 p-5 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.82, y: 36 }} animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
              className="w-full max-w-[380px] rounded-[1.75rem] bg-white p-5 text-center shadow-2xl">
              <p className="font-display text-2xl font-extrabold text-deep">quiz intermission</p>
              <p className="text-sm font-extrabold text-mintdeep">first correct answer wins {room.quiz.prize} coins</p>
              <p className="mt-3 font-display text-lg font-extrabold text-deep">{room.quiz.q}</p>
              <div className="mt-3 flex justify-center gap-2">
                {room.quiz.options.map((option) => (
                  <motion.button key={option} type="button" whileTap={{ scale: 0.92 }}
                    onClick={() => emit('quiz:answer', { option })}
                    className="rounded-full bg-deep px-5 py-2.5 font-display font-extrabold text-white shadow">{option}</motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
        {room.finalCall && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 grid place-items-center bg-deep/55 p-5 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.82, y: 36 }} animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
              className="w-full max-w-[380px] rounded-[1.75rem] bg-white p-5 text-center shadow-2xl">
              <p className="text-5xl">🏠</p>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-deep">all or nothing</h3>
              <p className="text-sm font-bold text-navy/60">
                {room.players.find((p) => p.id === room.finalCall.playerId)?.name} won full house ({room.finalCall.amount} coins).
                flip within 10 seconds to double it or split with the room.
              </p>
              {room.finalCall.playerId === you.id && (
                <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => emit('finalcall:flip')}
                  className="mt-4 rounded-full bg-gradient-to-r from-gold to-amber-500 px-6 py-3 font-display text-lg font-extrabold text-amber-900 shadow">
                  🪙 flip coin
                </motion.button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[560px] -translate-x-1/2 px-3 pb-3">
        <div className="rounded-[1.6rem] bg-deep/95 p-2 shadow-2xl backdrop-blur">
          {isHost && room.phase === 'playing' && (
            <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => emit('game:draw')} disabled={rolling}
              className="mb-2 w-full rounded-full bg-gradient-to-r from-coral to-coraldeep py-3.5 font-display text-lg font-extrabold text-white shadow disabled:opacity-60">
              {rolling ? 'drawing…' : `draw next number · ${room.called.length}/90`}
            </motion.button>
          )}
          <div className="grid grid-cols-6 gap-1">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)}
                className={`relative rounded-2xl px-1 py-2 text-[11px] font-extrabold transition ${tab === id ? 'bg-white text-deep' : 'text-white/70 hover:bg-white/10'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}
