export const START_COINS = 500;
export const MAX_COINS = 1000;
export function updateWallet(player, delta) {
  player.wallet = Math.max(0, Math.min(MAX_COINS, player.wallet + delta));
  return player.wallet;
}
