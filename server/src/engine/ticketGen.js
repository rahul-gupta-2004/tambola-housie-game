const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function makeTicket() {
  const columns = [
    range(1, 9), range(10, 19), range(20, 29), range(30, 39), range(40, 49),
    range(50, 59), range(60, 69), range(70, 79), range(80, 90)
  ].map(shuffle);
  let rows;
  do {
    const pools = columns.map((c) => [...c]);
    rows = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
    const counts = Array(9).fill(0);
    for (let col = 0; col < 9; col++) {
      const row = Math.floor(Math.random() * 3);
      rows[row][col] = pools[col].pop();
      counts[col]++;
    }
    let added = 9;
    while (added < 15) {
      const col = Math.floor(Math.random() * 9);
      const row = Math.floor(Math.random() * 3);
      if (!rows[row][col] && counts[col] < 3 && rows[row].filter(Boolean).length < 5) {
        rows[row][col] = pools[col].pop();
        counts[col]++;
        added++;
      }
    }
  } while (rows.some((row) => row.filter(Boolean).length !== 5));
  for (let col = 0; col < 9; col++) {
    const values = rows.map((r) => r[col]).filter(Boolean).sort((a, b) => a - b);
    let i = 0;
    for (let row = 0; row < 3; row++) if (rows[row][col]) rows[row][col] = values[i++];
  }
  return rows;
}
