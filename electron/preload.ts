import { contextBridge, ipcRenderer } from 'electron';
import type {
  CheckInInput,
  CreatePaymentInput,
  CreateSaleInput,
  Customer,
  Instructor,
  Product,
  RenewMembershipInput
} from '../shared/types/ipc-contracts';
import { IPC_CHANNELS } from '../shared/types/ipc-contracts';

const gymApi = {
  customers: {
    list: (query?: string) => ipcRenderer.invoke(IPC_CHANNELS.customers.list, query),
    create: (payload: Omit<Customer, 'id'>) =>
      ipcRenderer.invoke(IPC_CHANNELS.customers.create, payload),
    update: (payload: Customer) => ipcRenderer.invoke(IPC_CHANNELS.customers.update, payload),
    getById: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.customers.getById, id)
  },
  instructors: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.instructors.list),
    create: (payload: Omit<Instructor, 'id'>) =>
      ipcRenderer.invoke(IPC_CHANNELS.instructors.create, payload),
    update: (payload: Instructor) => ipcRenderer.invoke(IPC_CHANNELS.instructors.update, payload)
  },
  settings: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.settings.getAll),
    setMany: (payload: Record<string, string>) =>
      ipcRenderer.invoke(IPC_CHANNELS.settings.setMany, payload)
  },
  attendance: {
    checkIn: (payload: CheckInInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.attendance.checkIn, payload),
    listByDate: (date: string) => ipcRenderer.invoke(IPC_CHANNELS.attendance.listByDate, date),
    listByRange: (startDate: string, endDate: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.attendance.listByRange, startDate, endDate),
    listByCustomer: (customerId: number) =>
      ipcRenderer.invoke(IPC_CHANNELS.attendance.listByCustomer, customerId)
  },
  memberships: {
    renew: (payload: RenewMembershipInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.memberships.renew, payload),
    getActiveByCustomer: (customerId: number) =>
      ipcRenderer.invoke(IPC_CHANNELS.memberships.getActiveByCustomer, customerId),
    listExpiring: (days: number) => ipcRenderer.invoke(IPC_CHANNELS.memberships.listExpiring, days)
  },
  payments: {
    create: (payload: CreatePaymentInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.payments.create, payload),
    listByDate: (date: string) => ipcRenderer.invoke(IPC_CHANNELS.payments.listByDate, date),
    listByCustomer: (customerId: number) =>
      ipcRenderer.invoke(IPC_CHANNELS.payments.listByCustomer, customerId)
  },
  loyalty: {
    getCard: (customerId: number) => ipcRenderer.invoke(IPC_CHANNELS.loyalty.getCard, customerId),
    history: (customerId: number) => ipcRenderer.invoke(IPC_CHANNELS.loyalty.history, customerId)
  },
  dashboard: {
    snapshot: () => ipcRenderer.invoke(IPC_CHANNELS.dashboard.snapshot)
  },
  products: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.products.list),
    create: (payload: Omit<Product, 'id'>) =>
      ipcRenderer.invoke(IPC_CHANNELS.products.create, payload),
    update: (payload: Product) => ipcRenderer.invoke(IPC_CHANNELS.products.update, payload),
    lowStock: () => ipcRenderer.invoke(IPC_CHANNELS.products.lowStock)
  },
  sales: {
    create: (payload: CreateSaleInput) => ipcRenderer.invoke(IPC_CHANNELS.sales.create, payload),
    listByDate: (date: string) => ipcRenderer.invoke(IPC_CHANNELS.sales.listByDate, date),
    listItemsBySale: (saleId: number) =>
      ipcRenderer.invoke(IPC_CHANNELS.sales.listItemsBySale, saleId),
    monthlySummary: (month: string) => ipcRenderer.invoke(IPC_CHANNELS.sales.monthlySummary, month)
  }
};

contextBridge.exposeInMainWorld('gymApi', gymApi);
