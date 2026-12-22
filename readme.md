# tambola housie game

a short and simple tambola housie game built with react, tailwind css and framer motion animations. ui inspired by the classic tambola behance design: sky blue header, hexagon logo badge, mint and coral pill buttons, light blue ticket grids and a full board modal. everything visible in the game is in lowercase.

## module plan

1. core game: room, 500 starting coins, 1 or 2 tickets at 100 coins each, valid 3x9 tickets with 15 numbers, dynamic pot, number caller, called-number board, marking, host auto-mark toggle that turns off for the last 5 turns
2. prizes and pot split - done: host manages the dynamic pot split, early 5, four corners, star, breakfast lunch dinner, golden number drawn before the game, one mini-dividend per ticket, then full house, anti-lag claim race, chain reaction tie settle by coin flip, rock paper scissors or split, bogey penalties
3. dual view and room feel - done: host tv view plus player phone view, live reactions, soundboard, custom number callouts and audios, name that tune caller, temperature check hot or cold, avatar emotion sync
4. betting and coins - done: side bet predictor for 20 coins on odd or even, number auction for a lucky number, live betting wall with 10 coin bets before the last 20 numbers, all or nothing final call, no-bet slot machine refill up to the 1000 coin cap
5. mini games and bonuses - done: quiz intermission every 10 to 15 turns with spin the wheel mcq, scratch card ticket, birthday bonus, after party spin
6. summary and polish - done: end of game summary cards for luckiest player, fastest finger, biggest spender and most bogeys, hall of shame mini-tab, final polish

## module 1

- every player starts with 500 digital coins
- every player can buy 1 or 2 tickets
- one ticket costs 100 coins
- every ticket has 3 rows, 9 columns and 15 numbers
- host can draw the next number
- called numbers are marked on tickets
- pot increases by 100 coins for every ticket bought
- auto-mark can be switched on or off by the host
- auto-mark is disabled for the last 5 turns, then tap numbers to mark them

## run

```bash
npm install
npm run dev
```

then open the local link shown in the terminal.
