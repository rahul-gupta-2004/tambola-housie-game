import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function SummaryPanel({
  name, coins, pot, claims, bogeys, claimLog, hits, calledCount, gameOver, onPlayAgain
}) {
  const [showSummary, setShowSummary] = useState(false);
  const wonPrizes = Object.entries(claims);
  const winnings = wonPrizes.reduce((sum, [, claim]) => sum + claim.amount, 0);
  const fastest = wonPrizes.length
    ? Math.min(...wonPrizes.map(([, claim]) => claim.turn))
    : null;
  const luck = calledCount ? Math.round((hits / Math.max(calledCount, 1)) * 100) : 0;

  const cards = [
    { icon: '🍀', title: 'luckiest player', value: name || 'player', note: `${hits} numbers marked, ${luck}% hit rate` },
    { icon: '⚡', title: 'fastest finger', value: fastest ? `turn ${fastest}` : 'no claim yet', note: fastest ? 'quickest prize claim of the game' : 'claim a prize to set the record' },
    { icon: '💸', title: 'biggest spender', value: `${pot} coins`, note: 'total pot built from tickets and bets' },
    { icon: '🙈', title: 'most bogeys', value: `${bogeys}`, note: bogeys ? 'false claims, minus 20 coins each' : 'clean game, no false claims' }
  ];

  const shame = claimLog.filter((entry) => entry.text.startsWith('bogey'));

  return (
    <section className="mt-5 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(11,79,113,0.12)] ring-1 ring-sky-100">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold text-deep">summary</h2>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => setShowSummary(true)}
          className="rounded-full bg-gradient-to-r from-mint to-mintdeep px-4 py-2 text-sm font-extrabold text-white shadow"
        >
          {gameOver ? 'see final summary' : 'preview summary'}
        </motion.button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {cards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.08, type: 'spring', stiffness: 200, damping: 18 }}
            className="rounded-2xl bg-skypale p-3"
          >
            <p className="text-2xl">{card.icon}</p>
            <p className="mt-1 text-xs font-extrabold text-navy/50">{card.title}</p>
            <p className="font-display text-lg font-extrabold leading-tight text-deep">{card.value}</p>
            <p className="text-[11px] font-bold leading-tight text-navy/50">{card.note}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 p-3 ring-1 ring-slate-200">
        <p className="font-display font-extrabold text-deep">🏆 hall of shame</p>
        {shame.length ? (
          <ul className="mt-1.5 space-y-1 text-sm font-bold text-navy/70">
            {shame.map((entry, index) => (
              <li key={index}>turn {entry.turn}: {entry.text}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm font-bold text-navy/55">
            empty for now. false claims, slowest reactions and unlucky streaks land here permanently.
          </p>
        )}
      </div>

      <AnimatePresence>
        {showSummary && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 grid place-items-center bg-deep/55 p-5 backdrop-blur-sm"
            onClick={() => setShowSummary(false)}
          >
            <motion.div
              initial={{ scale: 0.8, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 20 }}
              className="w-full max-w-[400px] rounded-[1.75rem] bg-white p-5 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-center text-5xl">{claims.fullhouse ? '🏆' : '🎉'}</p>
              <h3 className="mt-2 text-center font-display text-2xl font-extrabold text-deep">
                {claims.fullhouse ? 'full house champion' : 'game summary'}
              </h3>
              <div className="mt-4 space-y-2 text-sm font-extrabold text-navy/80">
                <p className="flex justify-between rounded-xl bg-skypale px-3.5 py-2.5">
                  <span>player</span><span>{name || 'player'}</span>
                </p>
                <p className="flex justify-between rounded-xl bg-skypale px-3.5 py-2.5">
                  <span>coins left</span><span>{coins}</span>
                </p>
                <p className="flex justify-between rounded-xl bg-skypale px-3.5 py-2.5">
                  <span>prize winnings</span><span>{winnings} coins</span>
                </p>
                <p className="flex justify-between rounded-xl bg-skypale px-3.5 py-2.5">
                  <span>prizes won</span><span>{wonPrizes.length}</span>
                </p>
                <p className="flex justify-between rounded-xl bg-skypale px-3.5 py-2.5">
                  <span>bogeys</span><span>{bogeys}</span>
                </p>
              </div>
              {wonPrizes.length > 0 && (
                <p className="mt-3 text-center text-sm font-bold text-navy/60">
                  won: {wonPrizes.map(([id]) => id.replace('fullhouse', 'full house').replace('early5', 'early 5')).join(', ')}
                </p>
              )}
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="flex-1 rounded-full bg-white py-3 font-display font-extrabold text-navy ring-2 ring-sky-200"
                >
                  keep playing
                </button>
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 rounded-full bg-gradient-to-r from-coral to-coraldeep py-3 font-display font-extrabold text-white shadow"
                >
                  play again
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
