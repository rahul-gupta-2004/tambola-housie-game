const state = {
  coins: 500,
  pot: 0,
  tickets: [],
  called: [],
  remaining: [],
  started: false
};

const el = id => document.getElementById(id);
const shuffle = list => list.sort(() => Math.random() - 0.5);
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);

function make_ticket() {
  const columns = [
    range(1, 9), range(10, 19), range(20, 29), range(30, 39), range(40, 49),
    range(50, 59), range(60, 69), range(70, 79), range(80, 90)
  ].map(list => shuffle([...list]));

  let rows;
  do {
    rows = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
    const counts = Array(9).fill(0);

    // every column gets at least one number
    for (let col = 0; col < 9; col++) {
      const row = Math.floor(Math.random() * 3);
      rows[row][col] = columns[col].pop();
      counts[col]++;
    }

    // add six more numbers to reach fifteen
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
  } while (rows.some(row => row.filter(Boolean).length !== 5));

  for (let col = 0; col < 9; col++) {
    const values = rows.map(row => row[col]).filter(Boolean).sort((a, b) => a - b);
    let index = 0;
    for (let row = 0; row < 3; row++) {
      if (rows[row][col]) rows[row][col] = values[index++];
    }
  }
  return rows;
}

function render() {
  el('coins').textContent = state.coins;
  el('pot').textContent = state.pot;
  el('called-count').textContent = `${state.called.length} / 90`;
  el('last-number').textContent = state.called.at(-1) || '-';
  el('draw-number').disabled = !state.started || state.remaining.length === 0;

  const auto_mark_allowed = state.called.length < 85;
  el('auto-mark').disabled = !auto_mark_allowed;
  if (!auto_mark_allowed) el('auto-mark').checked = false;

  el('tickets').innerHTML = state.tickets.map((ticket, ticket_index) => `
    <article class="ticket">
      <h3>ticket ${ticket_index + 1}</h3>
      <div class="grid">
        ${ticket.flat().map(number => {
          const marked = number && state.called.includes(number) && el('auto-mark').checked;
          return `<div class="cell ${number ? '' : 'empty'} ${marked ? 'marked' : ''}">${number || ''}</div>`;
        }).join('')}
      </div>
    </article>
  `).join('');

  el('called-numbers').innerHTML = state.called.map(number => `<span>${number}</span>`).join('');
}

function start_game() {
  const count = Number(el('ticket-count').value);
  const cost = count * 100;
  if (state.coins < cost) {
    el('message').textContent = 'not enough coins for these tickets.';
    return;
  }
  state.coins -= cost;
  state.pot += cost;
  state.tickets = Array.from({ length: count }, make_ticket);
  state.called = [];
  state.remaining = shuffle(range(1, 90));
  state.started = true;
  el('start-game').disabled = true;
  el('message').textContent = `${el('player-name').value.toLowerCase() || 'player'} bought ${count} ticket${count > 1 ? 's' : ''}. good luck.`;
  render();
}

function draw_number() {
  const number = state.remaining.pop();
  if (!number) return;
  state.called.push(number);
  el('message').textContent = state.called.length >= 85
    ? `number ${number} called. auto-mark is off for the last 5 turns.`
    : `number ${number} called.`;
  render();
}

function reset_game() {
  state.coins = 500;
  state.pot = 0;
  state.tickets = [];
  state.called = [];
  state.remaining = [];
  state.started = false;
  el('auto-mark').checked = true;
  el('start-game').disabled = false;
  el('message').textContent = 'start the game to buy your ticket.';
  render();
}

el('start-game').addEventListener('click', start_game);
el('draw-number').addEventListener('click', draw_number);
el('reset-game').addEventListener('click', reset_game);
el('auto-mark').addEventListener('change', render);
render();
