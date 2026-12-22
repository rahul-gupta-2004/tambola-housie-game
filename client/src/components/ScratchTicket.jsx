import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// main ticket with a silver scratch-card coating: drag / rub to reveal numbers
export default function ScratchTicket({
  ticket, index, calledSet, marks, autoMark, scratchOn, onMark, golden
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const drawing = useRef(false);
  const [revealed, setRevealed] = useState(!scratchOn);
  const [percent, setPercent] = useState(0);
  const ticketKey = ticket.flat().join(',');
  const paintedKey = useRef(null);
  const scratchArea = useRef(0);
  const lastPoint = useRef(null);

  useEffect(() => {
    if (!scratchOn) { setRevealed(true); return; }
    if (paintedKey.current === ticketKey) return;
    paintedKey.current = ticketKey;
    setRevealed(false);
    setPercent(0);
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const paint = () => {
      const rect = wrap.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(0.35, '#f1f5f9');
      grad.addColorStop(0.55, '#94a3b8');
      grad.addColorStop(0.8, '#e2e8f0');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);
      // sparkle flecks
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
        ctx.fillRect(Math.random() * rect.width, Math.random() * rect.height, 2, 2);
      }
      ctx.fillStyle = 'rgba(71,85,105,0.85)';
      ctx.font = '800 17px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ scratch to reveal your ticket ✦', rect.width / 2, rect.height / 2 - 4);
      ctx.font = '700 12px Nunito, sans-serif';
      ctx.fillStyle = 'rgba(71,85,105,0.6)';
      ctx.fillText('rub with finger or mouse', rect.width / 2, rect.height / 2 + 16);
    };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [scratchOn, ticketKey]);

  function scratchAt(event) {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26 * (window.devicePixelRatio || 1), 0, Math.PI * 2);
    ctx.fill();
    const rect2 = canvas.getBoundingClientRect();
    if (lastPoint.current) {
      const dist = Math.hypot(event.clientX - lastPoint.current.x, event.clientY - lastPoint.current.y);
      scratchArea.current += dist * 52;
    }
    lastPoint.current = { x: event.clientX, y: event.clientY };
    const pct = Math.min(100, Math.round((scratchArea.current / (rect2.width * rect2.height)) * 100));
    setPercent(pct);
    if (pct > 42) setRevealed(true);
  }

  const isMarked = (number) =>
    Boolean(number) && (autoMark ? calledSet.has(number) : marks.includes(number));

  return (
    <motion.article
      initial={{ opacity: 0, y: 24, rotate: index ? 0.8 : -0.8 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 170, damping: 19, delay: index * 0.12 }}
      className="relative overflow-hidden rounded-3xl bg-white p-3 shadow-[0_14px_34px_rgba(11,79,113,0.16)] ring-1 ring-sky-100"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-xs font-extrabold tracking-wider text-navy/50">ticket no. 00{index + 1}</p>
        <p className="font-display text-xs font-bold italic text-sky-500">
          {scratchOn && !revealed ? `${percent}% scratched` : 'classic tambola'}
        </p>
      </div>
      <div ref={wrapRef} className="relative">
        <div className="grid grid-cols-9 gap-1">
          {ticket.flat().map((number, cell) => {
            const marked = isMarked(number);
            return (
              <motion.button
                key={cell}
                type="button"
                whileTap={number ? { scale: 0.86 } : undefined}
                onClick={() => number && onMark(number)}
                className={`relative grid aspect-[4/5] place-items-center rounded-lg font-display text-[15px] font-bold transition-colors duration-300 ${
                  !number
                    ? 'bg-sky-50'
                    : marked
                      ? 'bg-gradient-to-br from-mint to-mintdeep text-white shadow-inner'
                      : number === golden
                        ? 'bg-amber-100 text-amber-800 ring-2 ring-amber-300'
                        : 'bg-skypale text-deep ring-1 ring-sky-200 hover:bg-sky-100'
                }`}
              >
                {number || ''}
                <AnimatePresence>
                  {marked && (
                    <motion.span
                      initial={{ scale: 2.1, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 480, damping: 19 }}
                      className="pointer-events-none absolute inset-0 grid place-items-center text-lg"
                    >
                      ⭕
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
        <AnimatePresence>
          {scratchOn && !revealed && (
            <motion.canvas
              ref={canvasRef}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0 h-full w-full cursor-pointer touch-none rounded-xl"
              onPointerDown={(event) => {
                drawing.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                scratchAt(event);
              }}
              onPointerMove={(event) => drawing.current && scratchAt(event)}
              onPointerUp={() => { drawing.current = false; lastPoint.current = null; }}
              onPointerCancel={() => { drawing.current = false; }}
            />
          )}
        </AnimatePresence>
      </div>
      {scratchOn && !revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-2 w-full rounded-full bg-skypale py-1.5 text-xs font-extrabold text-navy/60 transition hover:bg-sky-100"
        >
          reveal without scratching
        </button>
      )}
    </motion.article>
  );
}
