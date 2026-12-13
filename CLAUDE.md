# My Stop

Get-off alarm for Even Realities G2 glasses: a Vite + TypeScript page that runs in a WebView inside the Even App and drives the glasses through the Even Hub SDK. What the app does, the demo flags and the privacy text are in [README.md](README.md). Drafts for coming features are in `specs/`.

This repo is shared (`Rupomi/g2_mystop`) and is also checked out as a submodule of a private workspace. It must build on its own: `npm install` here, with its own `package-lock.json`.

## Verify

A change is done when both hold:

1. `npm run check` is green (typecheck including tests, vitest, build). From the workspace root: `npm run check -w my-stop`.
2. You have seen it in the simulator, when it changes what the glasses show or how input behaves.

Simulator run, both in the background from this folder:

- `npm run dev` serves on port 5186 (strict: if taken, another dev server is still running).
- `npm run simulate:demo` opens `?demo=1&link` with the automation API on port 9899. `&link` holds each send back by the time the glasses need for it (`GLASSES_MS` in `glasses.ts`), so the run is at the pace of the glasses. `npm run simulate:fast` runs without it, for layout only.
- Poll `GET http://127.0.0.1:9899/api/ping` until `pong`, then `GET /api/console` until it holds `My Stop: glasses ready`.
- `GET /api/screenshot/glasses` (576×288 PNG, brightness in the alpha channel), `GET /api/screenshot/webview`, `POST /api/input` with `{"action":"click"}`; other actions: `up`, `down`, `double_click`, `long_press`.
- Stop both when done. A leftover `evenhub-simulator.exe` keeps port 9899; stop it by PID.

The automation API cannot type into the phone page. Reach states through the demo flags (`?demo=1` with `&at=`, `&miss=1`, `&cancel=1`, `&drift=1`, `&short=1`, `&fresh=1`, `&tone=1`, `&glasses=off`, `&timetable=1`, `&scr=deps|exit|ride|settings|fav`), and add a flag when a new state needs phone input. Under the dev server the console logs `My Stop: phase <name>` once per ride phase, so a scripted run can wait for one. Demo mode sends nothing to Transitous, so use it for every run that does not test the adapter itself.

The simulator proves layout and logic only. Fonts differ slightly from the firmware, and locked-phone behaviour needs a beta build on real glasses; say which of these a change still owes.

`npm run shots` (dev server running) saves a phone and a glasses image of every demo state to `shots/`, at simulator speed. Run it before and after a change of look and compare.

Run one test file with `npx vitest run src/ride.test.ts`.

## How the code is shaped

- Pure and tested: `ride.ts` (phase of a ride as a function of time and stop times), `band.ts` (what the glasses band says), `phoneview.ts` (what each phone screen shows, as data), `walk.ts`, `text.ts`, `model.ts`. New behaviour goes here first, test-first.
- Edges: `glasses.ts` is the only module that builds pages and parses host events; it turns them into `tap`, `up`, `down`, `long`. `transitous.ts` is the only module that calls `fetch`. `store.ts` owns bridge storage, `location.ts` the position, `alert.ts` vibration and tone, `phone.ts` the phone page: it and `spurt/` turn the data from `phoneview.ts` into markup, so wording and counting change in `phoneview.ts` and the look in `phone.ts` and `spurt/`.
- `app.ts` is the orchestrator: one mutable `state`, the gesture switch per screen, planning, polling and rendering, interleaved and untested. When a change touches a piece of it, move the decision into a pure module and test it there rather than growing `app.ts`.
- `demo.ts` implements the same source interface as `transitous.ts`; `main.ts` picks one. Time comes from `clock.ts` (`now()`), which the demo runs 6× fast, so ride logic never calls `Date.now` itself.

## Glasses rules that bind here

- The glasses show one text band at the bottom left, 1–3 lines, 324 px wide. Fit every string with `text.ts` (pretext metrics); never assume it fits.
- Double press belongs to the system exit dialog and is handled in `glasses.ts`. Long press is a shortcut only (ending a ride); nothing essential may depend on it.
- State worth keeping goes through `store.ts` into bridge storage, so a ride survives a reloaded WebView.
- Before using an SDK call new to you, read its declaration in `node_modules/@evenrealities/even_hub_sdk/dist/index.d.ts`. The SDK is 0.0.x and changes monthly.

## Boundaries

- **Push:** ask before every push; `git pull` before starting work. A push reaches the other maintainer.
- **Even Hub portal** (`evenhub create`, `upload`, `promote`, `delist`, `rm`): ask first. `package_id` and published versions are permanent. Raise `version` in `app.json` and `package.json` together.
- **Phone page design stays:** the Spurt design system in `src/spurt/` (tokens, Anton/Archivo, warm white, anthracite, signal orange), its components and the logo. Small adjustments are fine, a redesign is not.
- **Transitous** is free for non-commercial use only and is called without a key. Keep the app free and ad-free, keep requests sparse (no continuous polling of position-based queries), and keep `https://api.transitous.org` the only origin in code and in the `app.json` whitelist. A new endpoint or a changed use of the location also changes the privacy text in the README and the permission text in `app.json`.
- **No secrets** in code or `VITE_` variables: the `.ehpk` is a zip anyone can open.
- **The SDK, CLI and simulator are pinned exactly:** the SDK version decides the minimum Even App version (`--sdk-ver` in `pack`). Upgrade SDK or tools as a change of their own.
