// breakfast/lunch/dinner are column bands 1-3, 4-6, 7-9 per the spec
export const DIVIDENDS = [
  { id: 'early5', name: 'early 5', share: 10 },
  { id: 'corners', name: 'four corners', share: 10 },
  { id: 'star', name: 'star', share: 10 },
  { id: 'breakfast', name: 'breakfast', share: 10 },
  { id: 'lunch', name: 'lunch', share: 10 },
  { id: 'dinner', name: 'dinner', share: 10 },
  { id: 'golden', name: 'golden number', share: 10 },
  { id: 'fullhouse', name: 'full house', share: 30 }
];

const flat = (ticket) => ticket.flat().filter(Boolean);
const band = (ticket, from, to) =>
  ticket.flatMap((row) => row.slice(from, to + 1)).filter(Boolean);

export function cornerNumbers(ticket) {
  const top = ticket[0].filter(Boolean);
  const bottom = ticket[2].filter(Boolean);
  return [top[0], top[top.length - 1], bottom[0], bottom[bottom.length - 1]];
}
export function centreNumber(ticket) {
  const middle = ticket[1].filter(Boolean);
  return middle[Math.floor(middle.length / 2)];
}

export function dividendReady(id, ticket, calledSet, golden) {
  const numbers = flat(ticket);
  const all = (list) => list.length > 0 && list.every((n) => calledSet.has(n));
  switch (id) {
    case 'early5': return numbers.filter((n) => calledSet.has(n)).length >= 5;
    case 'corners': return all(cornerNumbers(ticket));
    case 'star': return all([...cornerNumbers(ticket), centreNumber(ticket)]);
    case 'breakfast': return all(band(ticket, 0, 2));
    case 'lunch': return all(band(ticket, 3, 5));
    case 'dinner': return all(band(ticket, 6, 8));
    case 'golden': return numbers.includes(golden) && calledSet.has(golden);
    case 'fullhouse': return numbers.every((n) => calledSet.has(n));
    default: return false;
  }
}

export function closeness(ticket, calledSet) {
  const numbers = flat(ticket);
  const hit = numbers.filter((n) => calledSet.has(n)).length;
  return numbers.length - hit;
}
