import { useMemo, useState } from 'react';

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

export default function App() {
  const [name, setName] = useState('rahul');
  const [ticketCount, setTicketCount] = useState(1);
  const [coins, setCoins] = useState(500);
  const [pot, setPot] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [called, setCalled] = useState([]);
  const [remaining, setRemaining] = useState([]);
  const [manualMarks, setManualMarks] = useState(new Set());
  const [autoMark, setAutoMark] = useState(true);
  const [started, setStarted] = useState(false);
  const [message, setMessage] = useState('start the game to buy your ticket.');

  const lastFive = called.length >= 85;
  const autoMarkOn = autoMark && !lastFive;
  const calledSet = useMemo(() => new Set(called), [called]);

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
    setStarted(true);
    setMessage(
      `${name.trim().toLowerCase() || 'player'} bought ${ticketCount} ticket${ticketCount > 1 ? 's' : ''}. good luck.`
    );
  }

  function drawNumber() {
    if (!remaining.length) return;
    const [number, ...rest] = remaining;
    const nextCalled = [...called, number];
    setRemaining(rest);
    setCalled(nextCalled);
    setMessage(
      nextCalled.length >= 85
        ? `number ${number} called. auto-mark is off for the last 5 turns. tap your numbers to mark them.`
        : `number ${number} called.`
    );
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
    setStarted(false);
    setMessage('start the game to buy your ticket.');
  }

  const isMarked = (number) =>
    Boolean(number) &&
    (autoMarkOn ? calledSet.has(number) : manualMarks.has(number));

  return (
    <main className="app">
      <header>
        <p className="tag">module 1: core game, react version</p>
        <h1>tambola housie</h1>
        <p>buy tickets, call numbers and mark your ticket.</p>
      </header>

      <section className="panel setup">
        <label>
          player name
          <input
            value={name}
            maxLength={20}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          tickets
          <select
            value={ticketCount}
            onChange={(event) => setTicketCount(Number(event.target.value))}
          >
            <option value={1}>1 ticket - 100 coins</option>
            <option value={2}>2 tickets - 200 coins</option>
          </select>
        </label>
        <button onClick={startGame} disabled={started}>start game</button>
      </section>

      <section className="stats">
        <div><span>coins</span><strong>{coins}</strong></div>
        <div><span>pot</span><strong>{pot}</strong></div>
        <div><span>called</span><strong>{called.length} / 90</strong></div>
        <div><span>last number</span><strong>{called.at(-1) || '-'}</strong></div>
      </section>

      <section className="panel controls">
        <button onClick={drawNumber} disabled={!started || !remaining.length}>
          draw next number
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={autoMarkOn}
            disabled={lastFive}
            onChange={(event) => setAutoMark(event.target.checked)}
          />
          auto-mark
        </label>
        <button className="soft" onClick={resetGame}>reset</button>
        <p id="message">{message}</p>
      </section>

      <section>
        <h2>your tickets</h2>
        {tickets.length === 0 && <p>no ticket yet. start the game first.</p>}
        <div className="tickets">
          {tickets.map((ticket, ticketIndex) => (
            <article className="ticket" key={ticketIndex}>
              <h3>ticket {ticketIndex + 1}</h3>
              <div className="grid">
                {ticket.flat().map((number, cellIndex) => (
                  <button
                    type="button"
                    key={cellIndex}
                    className={`cell ${number ? '' : 'empty'} ${isMarked(number) ? 'marked' : ''}`}
                    onClick={() => toggleMark(number)}
                  >
                    {number || ''}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>called numbers</h2>
        <div className="called-numbers">
          {called.map((number) => <span key={number}>{number}</span>)}
        </div>
      </section>
    </main>
  );
}
