# AFG Gym Desktop System

## Stack

- Electron
- React
- Tailwind CSS
- SQLite (better-sqlite3)

## Run (Development)

1. `npm install`
2. `npm run dev`

Renderer runs on `http://localhost:5173` and Electron opens automatically.

## Build

1. `npm run build`

Outputs:

- Renderer: `dist/`
- Electron main/preload: `dist-electron/`

## Implemented Core

- Database schema + migration bootstrap
- IPC contracts and handlers
- Attendance transaction logic
- Loyalty stamp/free-visit rule enforcement
- Membership renewal flow
- Payment create/list flow
