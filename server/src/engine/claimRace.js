// A claim opens a grace window; valid claims inside it race.
// One claimant wins outright, 2+ trigger a chain reaction.
export const GRACE_MS = 400;

export function openRace(dividendId, now = Date.now()) {
  return { dividendId, openedAt: now, closesAt: now + GRACE_MS, claims: [] };
}
export function addClaim(race, claim) {
  if (!race.claims.some((c) => c.playerId === claim.playerId)) race.claims.push(claim);
  return race;
}
export function resolveRace(race) {
  if (race.claims.length === 0) return { type: 'none' };
  if (race.claims.length === 1) return { type: 'winner', claim: race.claims[0] };
  return { type: 'chain', claims: race.claims };
}
export function settleChain(claims, method) {
  if (method === 'split') return { winners: claims, split: true };
  if (method === 'rps') {
    const moves = ['rock', 'paper', 'scissors'];
    const played = claims.map((c) => ({ ...c, move: moves[Math.floor(Math.random() * 3)] }));
    const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
    const unique = [...new Set(played.map((p) => p.move))];
    if (unique.length === 2) {
      const winningMove = beats[unique[0]] === unique[1] ? unique[0] : unique[1];
      return { winners: played.filter((p) => p.move === winningMove), played };
    }
    return { winners: [played[Math.floor(Math.random() * played.length)]], played };
  }
  // coin flip
  return { winners: [claims[Math.floor(Math.random() * claims.length)]], split: false };
}
