import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';

const QUESTIONS = [
  { q: 'how many numbers are on one tambola ticket?', options: ['10', '15', '20'], answer: '15' },
  { q: 'which number is called legs eleven?', options: ['7', '11', '21'], answer: '11' },
  { q: 'how many rows does a ticket have?', options: ['3', '4', '5'], answer: '3' },
  { q: 'what is the highest tambola number?', options: ['99', '100', '90'], answer: '90' }
];
const WHEEL = [20, 40, 60, 100, 30, 50];

export default function MiniGamesPanel({ calledCount, onCoins, setMessage, gameOver }) {
  const [quiz, setQuiz] = useState(null);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelPrize, setWheelPrize] = useState(null);
  const [scratched, setScratched] = useState(new Set());
  const [scratchPrize] = useState(() => [30, 50, 80, 120][Math.floor(Math.random() * 4)]);
  const [scratchClaimed, setScratchClaimed] = useState(false);
  const [birthdayClaimed, setBirthdayClaimed] = useState(false);
  const [partyResult, setPartyResult] = useState(null);
  const lastQuizTurn = useRef(0);

  useEffect(() => {
    if (
      calledCount > 0 &&
      calledCount % 12 === 0 &&
      lastQuizTurn.current !== calledCount &&
      !gameOver
    ) {
      lastQuizTurn.current = calledCount;
      setQuiz(QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]);
      setWheelPrize(null);
    }
  }, [calledCount, gameOver]);

  function spinWheel() {
    const prize = WHEEL[Math.floor(Math.random() * WHEEL.length)];
    setWheelAngle((angle) => angle + 720 + Math.random() * 360);
    setTimeout(() => setWheelPrize(prize), 900);
  }

  function answerQuiz(option) {
    if (!quiz) return;
    if (option === quiz.answer) {
      const prize = wheelPrize || 40;
      onCoins(prize);
      setMessage(`quiz correct. plus ${prize} coins.`);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.5 } });
    } else {
      setMessage(`quiz answer was ${quiz.answer}. better luck next intermission.`);
    }
    setQuiz(null);
  }

  function scratch(index) {
    setScratched((prev) => {
      const next = new Set(prev);
      next.add(index);
      if (next.size >= 9 && !scratchClaimed) {
        setScratchClaimed(true);
        onCoins(scratchPrize);
        setMessage(`scratch card revealed ${scratchPrize} coins.`);
        confetti({ particleCount: 60, spread: 65, origin: { y: 0.6 } });
      }
      return next;
    });
  }

  function birthday() {
    if (birthdayClaimed) return;
    setBirthdayClaimed(true);
    onCoins(100);
    setMessage('birthday bonus claimed. plus 100 coins, happy birthday.');
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.4 } });
  }

  function afterParty() {
    const prize = [0, 25, 50, 100, 200][Math.floor(Math.random() * 5)];
    setPartyResult(prize);
    if (prize) onCoins(prize);
    setMessage(prize ? `after-party spin paid ${prize} coins.` : 'after-party spin paid nothing. the party was the prize.');
  }

  return (
    <section className="mt-5 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(11,79,113,0.12)] ring-1 ring-sky-100">
      <h2 className="font-display text-xl font-extrabold text-deep">mini games &amp; bonuses</h2>
      <p className="text-xs font-bold text-navy/50">
        quiz intermission every 12 calls · next at turn {Math.ceil((calledCount + 1) / 12) * 12}
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-skypale p-3">
          <p className="font-display font-extrabold text-deep">🎫 scratch-card ticket</p>
          <p className="text-xs font-bold text-navy/55">scratch all 9 squares to reveal your bonus</p>
          <div className="mx-auto mt-2 grid w-36 grid-cols-3 gap-1.5">
            {Array.from({ length: 9 }, (_, index) => (
              <motion.button
                key={index}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => scratch(index)}
                className={`grid aspect-square place-items-center rounded-xl font-display font-extrabold transition ${
                  scratched.has(index)
                    ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-white'
                    : 'bg-gradient-to-br from-slate-300 to-slate-400 text-white hover:brightness-110'
                }`}
              >
                {scratched.has(index) ? '★' : '?'}
              </motion.button>
            ))}
          </div>
          <p className="mt-2 text-center text-sm font-extrabold text-navy/70">
            {scratchClaimed ? `won ${scratchPrize} coins` : `${scratched.size}/9 scratched`}
          </p>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl bg-gradient-to-br from-pink-50 to-rose-50 p-3 ring-1 ring-pink-100">
            <p className="font-display font-extrabold text-deep">🎂 birthday bonus</p>
            <p className="text-xs font-bold text-navy/55">playing on your birthday? the room gifts you 100 coins</p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={birthdayClaimed}
              onClick={birthday}
              className="mt-2 rounded-full bg-gradient-to-r from-pink-400 to-rose-500 px-4 py-2 text-sm font-extrabold text-white shadow disabled:opacity-50"
            >
              {birthdayClaimed ? 'bonus claimed ✓' : 'claim birthday bonus'}
            </motion.button>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 p-3 ring-1 ring-violet-100">
            <p className="font-display font-extrabold text-deep">🎡 after-party spin</p>
            <p className="text-xs font-bold text-navy/55">
              {gameOver ? 'game over, spin for a parting prize' : 'unlocks when the game ends'}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={!gameOver || partyResult !== null}
                onClick={afterParty}
                className="rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2 text-sm font-extrabold text-white shadow disabled:opacity-40"
              >
                spin
              </motion.button>
              {partyResult !== null && (
                <p className="font-display font-extrabold text-violet-700">
                  {partyResult ? `+${partyResult} coins` : 'no prize'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {quiz && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 grid place-items-center bg-deep/55 p-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.8, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
              className="w-full max-w-[380px] rounded-[1.75rem] bg-white p-5 text-center shadow-2xl"
            >
              <p className="font-display text-2xl font-extrabold text-deep">quiz intermission</p>
              <motion.div
                animate={{ rotate: wheelAngle }}
                transition={{ duration: 0.9, ease: [0.15, 0.9, 0.25, 1] }}
                className="mx-auto mt-4 grid h-28 w-28 place-items-center rounded-full bg-[conic-gradient(#63d6a4_0_60deg,#ff8a70_60deg_120deg,#38bdf8_120deg_180deg,#ffc53d_180deg_240deg,#a78bfa_240deg_300deg,#f472b6_300deg_360deg)] shadow-lg ring-4 ring-white"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-white font-display font-extrabold text-deep">
                  {wheelPrize ? `+${wheelPrize}` : 'spin'}
                </span>
              </motion.div>
              {!wheelPrize ? (
                <button
                  type="button"
                  onClick={spinWheel}
                  className="mt-4 rounded-full bg-gradient-to-r from-mint to-mintdeep px-5 py-2.5 font-display font-extrabold text-white shadow"
                >
                  spin the wheel
                </button>
              ) : (
                <>
                  <p className="mt-4 font-display text-lg font-extrabold text-deep">{quiz.q}</p>
                  <div className="mt-3 flex justify-center gap-2">
                    {quiz.options.map((option) => (
                      <motion.button
                        key={option}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => answerQuiz(option)}
                        className="rounded-full bg-deep px-5 py-2.5 font-display font-extrabold text-white shadow"
                      >
                        {option}
                      </motion.button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
