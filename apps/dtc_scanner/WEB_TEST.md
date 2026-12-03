# DTC Scanner — browser test

The DTC Scanner can be run in the repository's live MGU emulator. This is the preferred
interface-debugging path: it runs the **actual built app and actual kit runtime**, then draws
its frames with the same MGU GPU renderer compiled to WebAssembly. No MGU installation,
head unit, VM or Docker is required.

## Start

Requirements: Node.js and Python 3, matching the repository build requirements.

From the repository root:

```sh
npm run test:web:dtc
```

Open [http://localhost:8077](http://localhost:8077). The emulator builds `dtc_scanner`,
starts it against the stub head unit and opens the browser tester. The first run uses the
app's demo mode automatically when no diagnostic transport is available.

Equivalent direct command:

```sh
node kit/tools/emu.js dtc_scanner
```

## Material 3 Expressive visual QA

The visual layer in `mgu22_visual.js` applies Material 3 Expressive principles to the
fixed MGU canvas; it is a native canvas implementation, not Android Compose running on the
head unit. Verify the following at 1920 × 720:

- Tonal dark surfaces, rounded containers and consistent 20 px card geometry.
- Pill-shaped status chips and rounded action buttons.
- Selected navigation tab remains legible and visually distinct from inactive tabs.
- Primary Scan action, warning Clear action, busy and disabled states remain distinguishable.
- Text, diagnostic codes, status colours and chart contrast remain readable.
- No clipping or overlap in Faults, Check Control, Control units, Bus, Plausibility,
  Fault details, QR reports and Settings.
- Touch/controller targets still activate the same actions; confirmation timing is unchanged.

The visual module owns presentation only. Diagnostic transport, scan/clear handlers,
data models, persistence and page navigation must remain unchanged.

## What can be tested

- The real 1920 × 720 app surface, MGU22 visual treatment, page composition and text sizing.
- Mouse/touch hit targets, scrolling, page navigation, controller focus and keyboard input.
- App settings, theme changes, full/standard layout and the demo-data switch.
- Fault list, Check Control, ECU list, bus/timing page, Plausibility pages and detail/report
  screens that the emulator's stub runtime supports.
- Live reload: save a file under `apps/dtc_scanner/` or `kit/runtime/`; the emulator rebuilds
  and restarts the app while keeping the browser page open.
- Screenshots: use the emulator panel's **Screenshot** control to save the complete 1920 × 720
  display.

Use the emulator panel's **Settings** section to switch the DTC Scanner's `demo` setting to
`on` for a deterministic demo dataset, or `off` to inspect the no-diagnostic-data path.
Changing the setting applies immediately.

## What this does not emulate

The head unit is stubbed. The browser tester does not connect to a vehicle and cannot validate
real TASU/UDS replies, clearing fault memory on an ECU, live Check Control broadcasts, or actual
vehicle signals. Demo data is explicitly synthetic and must not be interpreted as a vehicle scan.
Final verification of diagnostic transport and real signal behaviour still requires the car.

## Renderer and debugging

The page exposes renderer FPS/draw time, app logs, build errors, screen stack and HMI controls.
The app itself runs under `kit/tools/hu-stub.js` with the repository's real runtime; the page
uses `kit/emu/web/gfx/mgu-gfx.js` and the committed WebAssembly renderer. This is not a separate
HTML mockup of the DTC screens.

See [the full emulator guide](../../docs/emulator.md) for controls, settings, live reload and
renderer details.


## Material 3 Expressive navigation and typography

- The DTC Scanner screen opts into the renderer's dedicated `headerExpressive` path through `screens[0].materialExpressive`; the legacy header remains the default for every other app.
- On both full-screen HMI chrome and the software preview, confirm that tabs use independent rounded tonal containers, a clearly selected state, consistent 8 px spacing, and readable labels at both 1600×520 and 2880×764.
- Confirm that `tabRects` still tracks the visible tab bounds and that touch and iDrive controller focus/selection still route to the same page indices.
- Confirm badges remain visible without covering the final tab, and that title/tab layout does not clip on the 1600 px HMI7 width.
- The DTC Scanner opts into Roboto Flex atlas families through the display's presentation-only `fontMap`: `label` → `m3_label`, `bold` → `m3_bold`, `light` → `m3_light`, and `num` → `m3_num`. Existing call sites and their sizing/spacing remain intact.
- The atlases include Latin-1 and basic Cyrillic (including Ё/ё) in the same Roboto Flex family, so Russian strings do not fall through to the legacy Ubuntu Cyrillic atlas. The variable font source and SIL OFL 1.1 license are stored under `kit/tools/fonts/`; generated atlas JSON is packaged from `kit/runtime/fonts/`.
- The three active atlas families occupy about 3.22 million alpha pixels in total. The baking workflow enforces a 4.5-million-pixel budget and validates Latin/Cyrillic glyph coverage before committing generated files.
- `kit/tools/test_m3_fonts.js` checks atlas presence, Cyrillic/Latin glyph availability, font-map resolution, and consistent text measurement/drawing on both modern Node and the head-unit's Node 8 runtime.
- Confirm headings, body copy, small labels, DTC codes, numeric values and Russian diagnostic strings across Faults, Check Control, Control units, Bus, Plausibility, details, reports and Settings. Verify that every string is measured with the same mapped family that draws it.
