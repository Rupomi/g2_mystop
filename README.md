# My Stop

Get-off alarm for Even Realities G2 glasses. Pick where you are going on the phone, put the phone away,
and the glasses tell you one stop ahead when to get off — at the bottom-left edge of the display, never
in the middle of your view.

Built for the Even Hub Challenge (Transit track). Free, no ads, no accounts, GPL-3.0.

## What it does

- **Quick ride** (first entry on the glasses): departures from all stops in walking distance; press a
  departure, then the stop to get off at. Or type a destination on the phone under **Where to?**.
- **Start somewhere else** (phone): pick a stop or address instead of your location. It applies to the
  next ride only, on the phone and on the glasses, and is never stored.
- **Favorites** (up to 6): a destination, optionally a fixed start stop and an early warning two stops ahead.
  Swipe on the glasses to pick one, press to see the next connection, press again to start.
- **During the ride** the glasses show the stops to go, then *Get off next*, then *Get off now*
  (pulsing frame), the transfer card (line, platform, minutes) and *Arrived*. Long press ends a ride,
  double press opens the system quit dialog.
- **Missed connection:** when the first vehicle arrives too late (or the connection is cancelled),
  My Stop looks up the next connection from the change stop to the same destination and the transfer
  card says *Missed · next to …*. Without one it shows *Connection missed · Check on the phone*.
- **Back on the phone:** the arrow at the top of each phone screen goes one step back. There is no
  swipe back: the Even app answers a sideways swipe with its own leave dialog.
- The route on the phone marks each part with a small symbol: train, bus or on foot.
- Live times from [Transitous](https://transitous.org/sources/) where the operator publishes them,
  timetable otherwise. Hints that rest on the timetable alone, or on data older than 90 s, carry a
  leading *~*; the phone says which it is. A cancelled trip (or a skipped boarding or exit stop) shows
  *Cancelled – check yourself*. A ride survives an app restart and ends by itself after arrival.
- **Position check:** over the last two stops the app compares where you are with your exit stop,
  on the device. Even when close (300 m, more for fast trains), *Get off now* waits for departure
  from the previous stop, up to 20 s before arrival. On a line without live times it also waits while
  you are not close yet, so a late bus does not
  set the alarm off minutes early. Without a position for 25 s the timetable alone counts again.
- **Phone alert (experimental, off by default):** two switches on the phone, *Vibrate* and *Tone*. With
  them the phone buzzes or beeps with *Get off next* and *Get off now*, the latter again every 8 s
  until it is confirmed or over, for a rider who is not looking. *Test in 10 s* shows whether your
  phone does it while locked.
- While riding, press shows the next three stops with times; swipe pages through the rest.
- **Receipt:** on arrival the glasses say what the ride asked of you, e.g. *Arrived · Steintor · 07:31*
  and below it *3 hints · 0 inputs · 23 min*. It counts what the glasses really showed and every press
  or swipe before arrival. The phone lists the hints with their times, and keeps the receipt of the
  last ride on the start screen.

## Run it

Needs Node 22.13 or newer.

```
npm install
npm run dev          # http://localhost:5186 — phone page plus a glasses preview on wide screens
npm test             # ride logic and text fitting (vitest)
npm run check        # type check + tests + build; a change is done when this is green
npm run build        # production build into dist/
npm run pack         # check + mystop.ehpk for the Even Hub
```

**Logo:** the route draws the M of "My stop"; its right leg runs to the baseline and ends at
your stop (orange dot). The phone header shows mark + "y stop" (Space Grotesk 700, `@fontsource/space-grotesk`),
`public/favicon.svg` the mark alone in colour; `icon.png` is the 24×24 store icon in the Even Hub's
one-colour 2×2-pixel format (`evenhub create … --icon icon.png`).

**Demo mode:** add `?demo=1` (`http://localhost:5186/?demo=1`). Simulated network in
Hannover, starting at the square Am Küchengarten in Linden (Bus 170, Bus 700, Line 6), the clock runs 6× fast, two
favorites are preset. `&at=07:40` starts the demo clock at that time of day (store screenshots). Nothing is sent to Transitous in demo mode. With `?demo=1&miss=1` the buses run
7 min late, so the favorite *Messe* misses its change at Steintor and shows the new connection.
With `?demo=1&cancel=1` Bus 170 is reported as cancelled with the first live update.
With `?demo=1&short=1` take a bus from Am Küchengarten to Steintor. It waits at Goetheplatz
until 40 s before arrival. *Get off next* stays on until departure, then *Get off now* appears.
With `?demo=1&drift=1` Bus 170, which has no live times, really runs 3 min behind its timetable: only
the simulated position shows it, and the position check keeps *Get off now* back until the bus is close.
In the demo the rider's position moves along the ride.

Flags that stand in for taps on the phone page, which the simulator cannot make:
`&fresh=1` is a first visit (no favorite, no last ride). `&tone=1` or `&tone=0` sets the phone tone.
`&glasses=off` reports the glasses as disconnected. `&timetable=1` rides a line without live times
and without a position, so the alarm says "Soon".
`&scr=deps` opens the departures nearby, `&scr=exit` the stops of the first departure with live
times, and `&scr=ride` starts a ride on it to the second stop. `&scr=settings` opens the settings
and `&scr=fav` the first favorite. `&scr=change` starts a ride with a change, the first
favorite's connection.

**Simulator:** with the dev server running, `npm run simulate` (or `npm run simulate:demo`). Its automation API is on port 9899.
Both open the app with `&link`: under the dev server, each send to the glasses is then held back by
the time the glasses need for it (265 ms for a text update, 165 ms for a new page), because the
simulator takes any send in about 15 ms. `npm run simulate:fast` runs the demo without the delay,
for checking layout only. A packed build contains none of this.

**Screenshots of every state:** with the dev server running, `npm run shots` walks the demo through
the start page, a first visit, departures, the exit choice and a whole ride, and saves a phone and a
glasses image of each to `shots/` (ignored by git). `SHOTS_OUT=shots/before npm run shots` writes
elsewhere, `npm run shots -- ride exit` takes only those states. It starts its own simulator on port
9897 at simulator speed and takes about four minutes.

**On the glasses:** `npx evenhub qr --url http://<your-pc-ip>:5186` and scan the code in the Even app.
QR sideloading does not show background behaviour with a locked phone; test that with a beta build.

## Layout

| File | Role |
|---|---|
| `src/ride.ts` | Pure ride state: phase = f(now, stop times). Alarm 45 s before arrival, stale after 90 s, missed connection below 30 s to change, poll interval, check of stored rides. Also the receipt: the log of hints shown and the line for *Arrived*; and the position check before getting off (`exitAt`, `notePosition`). |
| `src/app.ts` | Screens, gestures and glasses texts, planning, polling, persistence. |
| `src/glasses.ts` | Even Hub page: one bottom-left text band (1–3 lines), brightness, frame. |
| `src/phone.ts` | Phone page in the Spurt design system (`src/spurt/`), plus the glasses preview. |
| `src/transitous.ts` | Transitous (MOTIS) adapter: geocode, stops nearby, departures, plan, trip. |
| `src/demo.ts` | Simulated source for the demo. |
| `src/alert.ts` | Phone alert: vibration and a Web Audio tone, and what the phone made of them. |
| `src/text.ts` | Fitting text to the 324 px band with the firmware font metrics (`@evenrealities/pretext`). |

## Privacy

The location leaves the device only as the start of a query to `api.transitous.org`, rounded to
4 decimals (~10 m): when you open the app or come back to it (to show the stops near you on the start
screen; at most once in 2 minutes unless you moved 100 m), when you start a ride, search for a
destination or stop, or look up departures nearby — never continuously. Over the last two stops of a
ride the app asks for the location every 10 s and compares it with your exit stop on the device; these
positions are not sent, and only the distance to the stop is kept, with the active ride. On the walk to
the first stop it asks every 10 s as well, to show the walk left and whether you will make it; these
positions stay on the phone, in memory only. Favorites, the active ride and
the receipt of the last ride (destination, lines, times, hints shown, number of inputs) are stored on the
device only.

Hints without guarantee; announcements on site take priority.

## Not yet done

- The alarm pulse rebuilds the page once a second (border width cannot be changed by a text upgrade).
- `evenhub pack -c` (package id availability check) needs an Even Hub login and was not run.
- Locked-phone tests (R-01 to R-06) need a beta build on real glasses.
- The position check and the phone alert were only run in the browser demo. Whether the Even app hands out
  a location, lets the page vibrate or plays its tone while the phone is locked has to be tried on a
  device (the Even Hub SDK itself has no vibration, notification or sound output).

## License

GPL-3.0-only, see `LICENSE`. Even Hub SDK and pretext are MIT.
Fonts: Anton, Archivo and Space Grotesk under the SIL Open Font License 1.1, Material Symbols under
the Apache License 2.0 (see `src/spurt/fonts/`).
