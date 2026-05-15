import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/types/ipc-contracts';
import { checkInCustomer } from '../services/attendance.service';
import {
  listAttendanceByCustomer,
  listAttendanceByDate,
  listAttendanceByRange
} from '../services/attendance-query.service';
import { createPayment } from '../services/payment.service';
import { listPaymentsByCustomer, listPaymentsByDate } from '../services/payment-query.service';
import { renewMembership } from '../services/membership.service';
import {
  getActiveMembershipByCustomer,
  listExpiringMemberships
} from '../services/membership-query.service';
import {
  createCustomer,
  getCustomerById,
  listCustomers,
  updateCustomer
} from '../services/customer.service';
import { getLoyaltyCard, getLoyaltyHistory } from '../services/loyalty-query.service';
import {
  createInstructor,
  listInstructors,
  updateInstructor
} from '../services/instructor.service';
import { getAllSettings, setManySettings } from '../services/settings.service';
import { db } from '../db/connection';
import {
  createProduct,
  listLowStockProducts,
  listProducts,
  updateProduct
} from '../services/product.service';
import { createSale } from '../services/sales.service';
import {
  getMonthlySalesSummary,
  listSaleItemsBySale,
  listSalesByDate
} from '../services/sales-query.service';
import {
  parseCheckInInput,
  parseCreatePaymentInput,
  parseCreateSaleInput,
  parseCustomerCreateInput,
  parseCustomerUpdateInput,
  parseInstructorCreateInput,
  parseInstructorUpdateInput,
  parseProductCreateInput,
  parseProductUpdateInput,
  parseRenewMembershipInput,
  parseSettingsPayload
} from './validators';

function parsePositiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid ${field}: expected positive integer.`);
  }
  return value;
}

function parseDateString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid ${field}: expected non-empty string.`);
  }
  return value.trim();
}

export function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.customers.list, (_event, query) =>
    listCustomers(typeof query === 'string' ? query : undefined)
  );
  ipcMain.handle(IPC_CHANNELS.customers.create, (_event, payload) =>
    createCustomer(parseCustomerCreateInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.customers.update, (_event, payload) =>
    updateCustomer(parseCustomerUpdateInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.customers.getById, (_event, id) =>
    getCustomerById(parsePositiveInt(id, 'id'))
  );

  ipcMain.handle(IPC_CHANNELS.instructors.list, () => listInstructors());
  ipcMain.handle(IPC_CHANNELS.instructors.create, (_event, payload) =>
    createInstructor(parseInstructorCreateInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.instructors.update, (_event, payload) =>
    updateInstructor(parseInstructorUpdateInput(payload))
  );

  ipcMain.handle(IPC_CHANNELS.settings.getAll, () => getAllSettings());
  ipcMain.handle(IPC_CHANNELS.settings.setMany, (_event, payload) =>
    setManySettings(parseSettingsPayload(payload))
  );

  ipcMain.handle(IPC_CHANNELS.attendance.checkIn, (_event, payload) =>
    checkInCustomer(parseCheckInInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.attendance.listByDate, (_event, date) =>
    listAttendanceByDate(parseDateString(date, 'date'))
  );
  ipcMain.handle(IPC_CHANNELS.attendance.listByRange, (_event, startDate, endDate) =>
    listAttendanceByRange(
      parseDateString(startDate, 'startDate'),
      parseDateString(endDate, 'endDate')
    )
  );
  ipcMain.handle(IPC_CHANNELS.attendance.listByCustomer, (_event, customerId) =>
    listAttendanceByCustomer(parsePositiveInt(customerId, 'customerId'))
  );

  ipcMain.handle(IPC_CHANNELS.memberships.renew, (_event, payload) =>
    renewMembership(parseRenewMembershipInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.memberships.getActiveByCustomer, (_event, customerId) =>
    getActiveMembershipByCustomer(parsePositiveInt(customerId, 'customerId'))
  );
  ipcMain.handle(IPC_CHANNELS.memberships.listExpiring, (_event, days) =>
    listExpiringMemberships(parsePositiveInt(days, 'days'))
  );

  ipcMain.handle(IPC_CHANNELS.payments.create, (_event, payload) =>
    createPayment(parseCreatePaymentInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.payments.listByDate, (_event, date) =>
    listPaymentsByDate(parseDateString(date, 'date'))
  );
  ipcMain.handle(IPC_CHANNELS.payments.listByCustomer, (_event, customerId) =>
    listPaymentsByCustomer(parsePositiveInt(customerId, 'customerId'))
  );

  ipcMain.handle(IPC_CHANNELS.loyalty.getCard, (_event, customerId) =>
    getLoyaltyCard(parsePositiveInt(customerId, 'customerId'))
  );
  ipcMain.handle(IPC_CHANNELS.loyalty.history, (_event, customerId) =>
    getLoyaltyHistory(parsePositiveInt(customerId, 'customerId'))
  );

  ipcMain.handle(IPC_CHANNELS.dashboard.snapshot, () => {
    const today = new Date().toISOString().slice(0, 10);
    const todayCheckins = (
      db.prepare('SELECT COUNT(*) as c FROM attendance WHERE attendance_date = ?').get(today) as {
        c: number;
      }
    ).c;
    const todayCustomers = (
      db
        .prepare(
          'SELECT COUNT(DISTINCT customer_id) as c FROM attendance WHERE attendance_date = ?'
        )
        .get(today) as { c: number }
    ).c;
    const todayDaily = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM attendance WHERE attendance_date = ? AND visit_type IN ('daily', 'daily_with_instructor')"
        )
        .get(today) as { c: number }
    ).c;
    const todayMonthly = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM attendance WHERE attendance_date = ? AND visit_type IN ('monthly', 'monthly_with_instructor')"
        )
        .get(today) as { c: number }
    ).c;
    const todayRevenue = (
      db
        .prepare('SELECT COALESCE(SUM(amount),0) as s FROM payments WHERE date(paid_at) = ?')
        .get(today) as { s: number }
    ).s;
    const activeMonthlyMembers = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM memberships WHERE end_date IS NOT NULL AND end_date >= date('now')"
        )
        .get() as { c: number }
    ).c;
    const expiringIn7Days = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM memberships WHERE end_date BETWEEN date('now') AND date('now', '+7 day')"
        )
        .get() as { c: number }
    ).c;
    const productsSoldToday = (
      db
        .prepare(
          "SELECT COALESCE(SUM(quantity),0) as s FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE date(s.paid_at) = ? AND si.item_type = 'product'"
        )
        .get(today) as { s: number }
    ).s;
    const freeLoyaltyClaimsToday = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM loyalty_transactions WHERE type = 'free_visit_used' AND date(created_at) = ?"
        )
        .get(today) as { c: number }
    ).c;

    return {
      todayCheckins,
      todayCustomers,
      todayDaily,
      todayMonthly,
      todayRevenue,
      activeMonthlyMembers,
      expiringIn7Days,
      productsSoldToday,
      freeLoyaltyClaimsToday
    };
  });

  ipcMain.handle(IPC_CHANNELS.products.list, () => listProducts());
  ipcMain.handle(IPC_CHANNELS.products.create, (_event, payload) =>
    createProduct(parseProductCreateInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.products.update, (_event, payload) =>
    updateProduct(parseProductUpdateInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.products.lowStock, () => listLowStockProducts());

  ipcMain.handle(IPC_CHANNELS.sales.create, (_event, payload) =>
    createSale(parseCreateSaleInput(payload))
  );
  ipcMain.handle(IPC_CHANNELS.sales.listByDate, (_event, date) =>
    listSalesByDate(parseDateString(date, 'date'))
  );
  ipcMain.handle(IPC_CHANNELS.sales.listItemsBySale, (_event, saleId) =>
    listSaleItemsBySale(parsePositiveInt(saleId, 'saleId'))
  );
  ipcMain.handle(IPC_CHANNELS.sales.monthlySummary, (_event, month) =>
    getMonthlySalesSummary(parseDateString(month, 'month'))
  );
}
