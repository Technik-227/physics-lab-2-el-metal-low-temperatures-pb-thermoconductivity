# physics-lab-2-el-metal-low-temperatures-hydrostatic-pressure

# Lab 05 — Thermal Conductivity of Lead in the Superconducting State

A new virtual-lab module, built to sit alongside your existing Shubnikov–de
Haas (Lab 04) app and reuse its visual language, `zustand` store pattern,
and R3F/drei scene conventions. Unlike Lab 04 (which runs its physics
locally in the browser via `usePhysicsEngine.js`), this lab's simulation is
**authoritative on a Go backend** and streamed to the client over a
WebSocket, per the brief.

```
thermal-conductivity-lab/
├── backend/                     Go service (net/http + gorilla/websocket)
│   ├── go.mod
│   ├── main.go                  HTTP server, /ws upgrade endpoint
│   ├── protocol.go              CMD_*/EVT_* message contract (JSON)
│   ├── physics.go               λ(T) model, Hc(T), thermocouple/thermometer models
│   └── session.go               per-connection simulation actor (20 Hz tick)
└── frontend/
    └── ThermalConductivityLab/  drop-in React module
        ├── constants.js         geometry + CMD/EVT + imports shared MAT_* from ../constants
        ├── components3D.jsx     nested cryostat, N2 screen, Cu block, heaters, thermocouple
        ├── Scene3D.jsx
        ├── physicsModel.js      display-only JS mirror of physics.go (chart overlay curves)
        ├── store.js             zustand store (telemetry + dataset)
        ├── useThermalSocket.js  the *real* WebSocket hook (see note below)
        ├── ControlPanel.jsx     heater toggles/sliders, target temp, solenoid current
        ├── HardwareReadouts.jsx V7-27 / V7-34 / V2-38 digital displays
        ├── LambdaChart.jsx      SVG λ(T) curve chart, SC vs. normal, no chart dependency
        ├── ResultsPanel.jsx     T / P / ΔT / λ(T) measurements table
        ├── translations.js      en / uk strings
        └── Main.jsx             wires it all together
```

## Integration

The module assumes the same relative layout as your Lab 04 files (i.e. it
sits next to `constants.js`, `styles.js`, and `components3D.jsx` at
`src/.../ThermalConductivityLab/`). It imports a handful of shared
materials (`MAT_FRAME_METAL`, `MAT_BRASS_FITTING`, etc.) and the bench
geometry (`LabBench`) straight from your existing files so both labs look
like the same physical room. If your project structure differs, adjust the
`../constants` / `../components3D` / `../styles` import paths at the top of
each file.

Mount it the same way you mount `Main.jsx` today, e.g. add a route/tab that
renders `<ThermalConductivityLabMain />` from
`ThermalConductivityLab/Main.jsx`.

### Running the backend

```bash
cd backend
go mod tidy      # fetches github.com/gorilla/websocket
go run .         # listens on :8080, ws endpoint at /ws
```

### Pointing the frontend at it

`useThermalSocket.js` defaults to `ws://localhost:8080/ws`. Override with
`VITE_THERMAL_WS_URL` (Vite) or `REACT_APP_THERMAL_WS_URL` (CRA) for other
environments.

### A note on `useSimulationSocket.js`

The uploaded `useSimulationSocket.js` was byte-for-byte identical to
`usePhysicsEngine.js` — it never actually opened a socket, just re-ran the
same local `requestAnimationFrame` loop under a different name. Since this
lab's whole point is a server-authoritative simulation, I wrote
`useThermalSocket.js` from scratch as the real WebSocket client (connect,
reconnect with exponential backoff, command senders, event dispatch into
the store) rather than patching the placeholder. If Lab 04 itself is meant
to move to the Go backend at some point, this hook is a reasonable template
for that too.

## Physics model & assumptions

This is a teaching simulation, so — exactly like the existing SdH lab's
`FERMI_POCKETS` table — several constants below are *qualitative* fits
chosen to reproduce the right shapes (see the manual's Fig. 1 / Fig. 2),
not measured values. They're all isolated in `backend/physics.go` /
`frontend/.../physicsModel.js` (kept in sync) if you want to recalibrate:

- **Geometry**: rod diameter 4.35 mm, thermocouple gap `l` = 50 mm, giving
  `λ(T) = P·l / (ΔT·S)` as specified.
- **Field**: `H = I_solenoid × 650 Oe/A`.
- **Phase boundary**: `Hc(T) = Hc(0)·(1 − (T/Tc)²)`, the standard
  parabolic approximation, with `Tc = 7.2 K` (lead's bulk value) and
  `Hc(0) = 306 Oe` as given in the brief.
  ⚠️ **Worth double-checking**: the commonly tabulated bulk critical field
  for lead is `Hc(0) ≈ 803 Oe`, not 306 Oe. I implemented exactly the value
  you specified (it's clearly labeled/commented in `physics.go`), but if
  306 Oe was a transcription slip from a different sample or unit, you'll
  want to correct the constant before treating the simulation's absolute
  field values as realistic.
- **Normal-state λ(T)**: an empirical rise-peak-1/T² curve shaped after the
  manual's Fig. 1 (`(a·T)/(1+b·T³) + c`).
- **Superconducting-state λ(T)**: normal-state λ suppressed by `(T/Tc)^2.5`,
  approximating the "pure superconductor" curve in Fig. 2a (electronic
  conduction frozen out well below Tc, merging with the normal curve at Tc).
- **Thermocouple** (Au+0.03at.%Fe vs Cu): Seebeck coefficient modeled as
  `9 + 0.8·T` µV/K, typical order-of-magnitude for this pair at 2–10 K.
- **Semiconductor thermometer**: `R(T) = R0·exp(B/T)` with `R0 = 40 Ω`,
  `B = 18 K`, biased at the specified fixed 10 µA.
- **Voltmeter mapping** (per the manual's circuit, Fig. 4):
  - **V7-27** — gradient-heater voltage (heater treated as a fixed 120 Ω
    nichrome element for the `U = √(P·R)` readout).
  - **V7-34** — semiconductor thermometer voltage (`I_therm × R(T)`).
  - **V2-38** — differential thermocouple EMF (µV).

## What's *not* included

This delivers the full backend + the core UI/3D/chart layer. It does not
include: a router/tab wiring into your existing `Main.jsx` (I don't have
your top-level app shell), CI/deploy config for the Go service, or a
`TermsModal`/`AboutModal` pair for this lab (reuse your existing ones if
they're generic, or say the word and I'll adapt them).