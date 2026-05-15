# Backend Wiring Notes

Implemented in this scaffold:

- Electron boot in `electron/main.ts`
- Secure preload bridge in `electron/preload.ts`
- SQLite connection + migration bootstrap in `electron/db/connection.ts`
- IPC registration in `electron/ipc/register-handlers.ts`
- Core transactional check-in logic in `electron/services/attendance.service.ts`
  - Daily visit: payment required +1 loyalty stamp
  - 10 stamps reached: free visit eligibility granted
  - Free visit check-in: consumes 10 stamps, no payment
  - Monthly visit: attendance only, no daily stamp

Still needed in your repo root (not yet added):

- `package.json` scripts for Electron + React build/run
- TS config + Vite/webpack wiring
- Dependency install: `electron`, `better-sqlite3`, `react-router-dom`, `typescript`
- UI page implementations beyond stubs
