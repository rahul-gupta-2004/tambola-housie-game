export const PRIZES = [
  { id: 'early5', name: 'early 5', icon: '✋', share: 10, hint: 'any 5 numbers on one ticket' },
  { id: 'corners', name: 'four corners', icon: '🔲', share: 10, hint: 'all 4 corner numbers' },
  { id: 'star', name: 'star', icon: '⭐', share: 10, hint: 'four corners plus the centre number' },
  { id: 'breakfast', name: 'breakfast', icon: '🍳', share: 10, hint: 'top line complete' },
  { id: 'lunch', name: 'lunch', icon: '🍛', share: 10, hint: 'middle line complete' },
  { id: 'dinner', name: 'dinner', icon: '🍽️', share: 10, hint: 'bottom line complete' },
  { id: 'golden', name: 'golden number', icon: '🌟', share: 10, hint: 'the golden number is on your ticket and called' },
  { id: 'fullhouse', name: 'full house', icon: '🏠', share: 30, hint: 'all 15 numbers on one ticket' }
];

const flat = (ticket) => ticket.flat().filter(Boolean);
const rowNumbers = (ticket, row) => ticket[row].filter(Boolean);

export function cornerNumbers(ticket) {
  const top = rowNumbers(ticket, 0);
  const bottom = rowNumbers(ticket, 2);
  return [top[0], top[top.length - 1], bottom[0], bottom[bottom.length - 1]];
}

export function centreNumber(ticket) {
  const middle = rowNumbers(ticket, 1);
  return middle[Math.floor(middle.length / 2)];
}

export function prizeReady(prizeId, ticket, calledSet, golden) {
  const numbers = flat(ticket);
  const hit = numbers.filter((n) => calledSet.has(n));
  const allHit = (list) => list.every((n) => calledSet.has(n));
  switch (prizeId) {
    case 'early5':
      return hit.length >= 5;
    case 'corners':
      return allHit(cornerNumbers(ticket));
    case 'star':
      return allHit([...cornerNumbers(ticket), centreNumber(ticket)]);
    case 'breakfast':
      return allHit(rowNumbers(ticket, 0));
    case 'lunch':
      return allHit(rowNumbers(ticket, 1));
    case 'dinner':
      return allHit(rowNumbers(ticket, 2));
    case 'golden':
      return numbers.includes(golden) && calledSet.has(golden);
    case 'fullhouse':
      return hit.length === 15;
    default:
      return false;
  }
}

export function prizeProgress(prizeId, ticket, calledSet, golden) {
  const numbers = flat(ticket);
  const count = (list) => list.filter((n) => calledSet.has(n)).length;
  switch (prizeId) {
    case 'early5':
      return `${Math.min(count(numbers), 5)}/5`;
    case 'corners':
      return `${count(cornerNumbers(ticket))}/4`;
    case 'star':
      return `${count([...cornerNumbers(ticket), centreNumber(ticket)])}/5`;
    case 'breakfast':
      return `${count(rowNumbers(ticket, 0))}/5`;
    case 'lunch':
      return `${count(rowNumbers(ticket, 1))}/5`;
    case 'dinner':
      return `${count(rowNumbers(ticket, 2))}/5`;
    case 'golden':
      return numbers.includes(golden) ? (calledSet.has(golden) ? 'called' : 'on ticket') : 'not on ticket';
    case 'fullhouse':
      return `${count(numbers)}/15`;
    default:
      return '';
  }
}
