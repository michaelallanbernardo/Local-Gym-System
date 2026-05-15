import type { IpcContract } from './types/ipc-contracts';

declare global {
  interface Window {
    gymApi: IpcContract;
  }
}

export {};
