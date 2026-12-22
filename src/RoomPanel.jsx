import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export const CALLOUTS = {
  1: 'kelly\'s eye, number 1',
  7: 'lucky seven',
  11: 'legs eleven',
  22: 'two little ducks',
  33: 'dirty knee, 33',
  44: 'droopy drawers, 44',
  55: 'snakes alive, 55',
  66: 'clickety click, 66',
  77: 'sunset strip, 77',
  88: 'two fat ladies, 88',
  90: 'top of the shop, 90'
};

const REACTIONS = ['😂', '🔥', '😱', '👏', '💃', '🍀'];
const TUNES = [
  { name: 'kal ho naa ho', notes: [523, 587, 659] },
  { name: 'tum hi ho', notes: [440, 523, 587] },
  { name: 'chaiyya chaiyya', notes: [659, 587, 523] }
];

function beep(freq, delay = 0, length = 0.18) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.12, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + length);
  } catch {
    // sound is optional
  }
}

export default function RoomPanel({
  view, setView, called, lastNumber, hits, onCoins, setMessage
}) {
  const [floaters, setFloaters] = useState([]);
  const [temp, setTemp] = useState({ hot: 0, cold: 0, mine: null });
  const [tune, setTune] = useState(null);
  const [tuneGuess, setTuneGuess] = useState('');

  const mood = hits >= 10 ? '🤩' : hits >= 5 ? '😄' : hits >= 1 ? '🙂' : '😴';

  function react(emoji) {
    const id = Date.now() + Math.random();
    setFloaters((list) => [...list.slice(-11), { id, emoji, x: 8 + Math.random() * 84 }]);
    setTimeout(() => setFloaters((list) => list.filter((f) => f.id !== id)), 2400);
  }

  function playTune() {
    const pick = TUNES[Math.floor(Math.random() * TUNES.length)];
    setTune(pick);
    setTuneGuess('');
    pick.notes.forEach((note, i) => beep(note, i * 0.32, 0.3));
    setMessage('name that tune. first correct guess wins 25 coins.');
  }

  function guessTune() {
    if (!tune) return;
    if (tuneGuess.trim().toLowerCase() === tune.name) {
      onCoins(25);
      setMessage(`correct, that was ${tune.name}. plus 25 coins.`);
      setTune(null);
    } else {
      setMessage('not that tune. listen again or try another guess.');
    }
  }

  return (
    <section className="relative mt-5 overflow-hidden rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(11,79,113,0.12)] ring-1 ring-sky-100">
      <div className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {floaters.map((floater) => (
            <motion.span
              key={floater.id}
              initial={{ y: 220, opacity: 0, scale: 0.6 }}
              animate={{ y: -30, opacity: 1, scale: 1.25 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.2, ease: 'easeOut' }}
              className="absolute text-3xl"
              style={{ left: `${floater.x}%` }}
            >
              {floater.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold text-deep">room</h2>
          <div className="flex rounded-full bg-skypale p-1 ring-1 ring-sky-100">
            {['player', 'host tv'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={`relative rounded-full px-3.5 py-1.5 text-sm font-extrabold transition ${
                  view === option ? 'text-white' : 'text-navy/60'
                }`}
              >
                {view === option && (
                  <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-deep" />
                )}
                <span className="relative">{option}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-skypale px-4 py-3">
          <motion.span
            key={mood}
            initial={{ scale: 0.5, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 14 }}
            className="text-4xl"
          >
            {mood}
          </motion.span>
          <div>
            <p className="font-display font-extrabold text-deep">
              {lastNumber ? (CALLOUTS[lastNumber] || `number ${lastNumber}`) : 'waiting for the first call'}
            </p>
            <p className="text-xs font-bold text-navy/55">
              avatar mood follows your {hits} marked numbers
            </p>
          </div>
        </div>

        {view === 'host tv' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-3 rounded-2xl bg-deep p-4 text-white"
          >
            <p className="text-center font-display text-lg font-extrabold">host board</p>
            <p className="text-center font-display text-6xl font-extrabold text-gold">
              {lastNumber || '—'}
            </p>
            <div className="mt-3 grid grid-cols-10 gap-1">
              {Array.from({ length: 90 }, (_, i) => i + 1).map((number) => (
                <span
                  key={number}
                  className={`grid aspect-square place-items-center rounded-full text-[10px] font-extrabold ${
                    called.includes(number)
                      ? number === lastNumber
                        ? 'bg-coraldeep text-white'
                        : 'bg-sky-400 text-deep'
                      : 'bg-white/10 text-white/40'
                  }`}
                >
                  {number}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        <p className="mt-4 text-sm font-extrabold text-navy/70">live reactions</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {REACTIONS.map((emoji) => (
            <motion.button
              key={emoji}
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={() => react(emoji)}
              className="grid h-11 w-11 place-items-center rounded-full bg-skypale text-xl ring-1 ring-sky-100 transition hover:bg-sky-100"
            >
              {emoji}
            </motion.button>
          ))}
        </div>

        <p className="mt-4 text-sm font-extrabold text-navy/70">soundboard</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {[
            ['🥁 drum roll', () => [196, 196, 196, 262].forEach((n, i) => beep(n, i * 0.14, 0.12))],
            ['🎉 cheer', () => [523, 659, 784].forEach((n, i) => beep(n, i * 0.16, 0.25))],
            ['😮 gasp', () => beep(880, 0, 0.35)],
            ['🔔 bell', () => beep(1318, 0, 0.5)]
          ].map(([label, play]) => (
            <motion.button
              key={label}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={play}
              className="rounded-full bg-white px-3.5 py-2 text-sm font-extrabold text-deep ring-2 ring-sky-200 transition hover:bg-skypale"
            >
              {label}
            </motion.button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-skypale p-3">
            <p className="font-display font-extrabold text-deep">temperature check</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => !temp.mine && setTemp({ ...temp, hot: temp.hot + 1, mine: 'hot' })}
                className={`flex-1 rounded-full py-2 text-sm font-extrabold text-white ${temp.mine === 'hot' ? 'bg-coraldeep' : 'bg-coral'}`}
              >
                🔥 hot {temp.hot}
              </button>
              <button
                type="button"
                onClick={() => !temp.mine && setTemp({ ...temp, cold: temp.cold + 1, mine: 'cold' })}
                className={`flex-1 rounded-full py-2 text-sm font-extrabold text-white ${temp.mine === 'cold' ? 'bg-navy' : 'bg-sky-400'}`}
              >
                🧊 cold {temp.cold}
              </button>
            </div>
          </div>
          <div className="rounded-2xl bg-skypale p-3">
            <p className="font-display font-extrabold text-deep">name that tune</p>
            <button
              type="button"
              onClick={playTune}
              className="mt-2 w-full rounded-full bg-gradient-to-r from-mint to-mintdeep py-2 text-sm font-extrabold text-white shadow"
            >
              🎵 play 2 second tune
            </button>
            {tune && (
              <div className="mt-2 flex gap-1.5">
                <input
                  value={tuneGuess}
                  onChange={(event) => setTuneGuess(event.target.value)}
                  placeholder="song name"
                  className="min-w-0 flex-1 rounded-full border-2 border-sky-200 bg-white px-3 py-1.5 text-sm font-bold outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={guessTune}
                  className="rounded-full bg-deep px-3 py-1.5 text-sm font-extrabold text-white"
                >
                  guess
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
