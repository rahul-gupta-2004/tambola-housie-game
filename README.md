# tambola housie game

real-time multiplayer tambola for 10 to 15 friends and family, remote or in one room.
react + vite + tailwind css client, node + express + socket.io authoritative server.
no ml, no supabase. ui inspired by the classic tambola behance design, everything lowercase.

## play live

https://tambola-housie-game.onrender.com

host creates a room and shares the 4 letter code, friends join from their phones.
deployed on render free tier, so the first open after a break can take up to a minute to wake up.
rooms live in server memory, so a restart clears active rooms.

## run

```bash
npm --prefix server install
npm --prefix client install
npm run build
npm start
```

then open http://localhost:4000. host creates a room, shares the 4 letter code,
guests join with name, avatar and optional birthday flag. no signup.
for dev with hot reload: `npm run dev:server` and `npm run dev:client` in two terminals.

routes: `/play/:roomCode` player phone view, `/host/:roomCode` host tv view.

## deploy (so friends can join from their phones)

`render.yaml` is ready: on render.com choose new > blueprint, pick this repo,
deploy. one free web service builds the client and runs the socket server,
health check is `/health`. share the render url, host creates a room,
friends join with the 4 letter code. rooms live in server memory, so a
restart or free-tier sleep clears active rooms.

## how it works

- server is the single source of truth: in-memory `Map<roomCode, RoomState>`,
  pure logic in `server/src/engine/` (ticketGen, dividendCheck, wallet, claimRace)
- reconnects: random `playerToken` in localStorage rebinds and emits `room:sync`
- `clientEventId` on buys, bets and claims prevents double-charging on retries
- wallet clamped 0 to 1000 by one `updateWallet` helper, start 500 coins
- tickets 100 coins, min 1 max 2, valid 3x9 with 15 numbers, 5 per row
- main tickets have a silver scratch-card coating, rub to reveal
- dividends: early 5, four corners, star, breakfast / lunch / dinner
  (column bands 1-3, 4-6, 7-9), golden number, full house.
  one mini-dividend per player before full house
- claims validated server-side with a 400ms grace window; 2+ valid claims
  trigger a chain reaction settled by coin flip, rock paper scissors or split
- all-or-nothing final call: 10 second prompt to double or split full house
- host auto-mark toggle, forced off for the last 5 turns
- reactions, soundboard, temperature check, avatar emotion sync, birthday bonus,
  hall of shame, summary cards (luckiest, fastest finger, biggest spender, most bogeys)
- side bet predictor 20 coins odd/even, number auction, live betting wall 10 coins,
  slot machine refill once per round, quiz intermission every 12 calls,
  name that tune for 25 coins, after-party spin
- custom callouts per number plus classic lingo, optional web speech voice

## structure

```text
tambola/
├── client/                  # react + vite
│   └── src/
│       ├── components/      # ScratchTicket
│       ├── pages/ hooks/ state/
│       └── App.jsx
└── server/                  # node + express + socket.io
    └── src/
        ├── index.js
        ├── socket/          # event handlers
        ├── engine/          # pure logic
        ├── store/           # in-memory room map
        └── data/            # callouts, quizzes, songs
```

## test

```bash
npm test
```
