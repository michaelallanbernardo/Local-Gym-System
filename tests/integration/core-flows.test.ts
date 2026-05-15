import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

let db: import('better-sqlite3').Database;
let createCustomer: typeof import('../../electron/services/customer.service').createCustomer;
let checkInCustomer: typeof import('../../electron/services/attendance.service').checkInCustomer;
let renewMembership: typeof import('../../electron/services/membership.service').renewMembership;
let createPayment: typeof import('../../electron/services/payment.service').createPayment;
let createProduct: typeof import('../../electron/services/product.service').createProduct;
let listProducts: typeof import('../../electron/services/product.service').listProducts;
let createSale: typeof import('../../electron/services/sales.service').createSale;
let setManySettings: typeof import('../../electron/services/settings.service').setManySettings;

beforeAll(async () => {
  const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'afg-system-tests-'));
  process.env.AFG_GYM_USER_DATA_PATH = testRoot;

  const connection = await import('../../electron/db/connection');
  connection.runMigrations();
  db = connection.db;

  ({ createCustomer } = await import('../../electron/services/customer.service'));
  ({ checkInCustomer } = await import('../../electron/services/attendance.service'));
  ({ renewMembership } = await import('../../electron/services/membership.service'));
  ({ createPayment } = await import('../../electron/services/payment.service'));
  ({ createProduct, listProducts } = await import('../../electron/services/product.service'));
  ({ createSale } = await import('../../electron/services/sales.service'));
  ({ setManySettings } = await import('../../electron/services/settings.service'));
});

afterAll(() => {
  db.close();
});

describe('core business flows', () => {
  it('prevents duplicate check-ins for the same customer/date', () => {
    const customer = createCustomer({ firstName: 'Ana', lastName: 'Dela Cruz' });

    const first = checkInCustomer({
      customerId: customer.id,
      checkinTimeIso: '2026-05-15T08:00:00.000Z'
    });

    expect(first.paymentRequired).toBe(true);

    expect(() => {
      checkInCustomer({
        customerId: customer.id,
        checkinTimeIso: '2026-05-15T10:00:00.000Z'
      });
    }).toThrow('already checked in');
  });

  it('renews monthly membership and returns computed end date and amount due', () => {
    const customer = createCustomer({ firstName: 'Ben', lastName: 'Santos' });

    const renewal = renewMembership({
      customerId: customer.id,
      planId: 2,
      startDate: '2026-05-01'
    });

    expect(renewal.membershipId).toBeGreaterThan(0);
    expect(renewal.endDate).toBe('2026-05-30');
    expect(renewal.amountDue).toBeGreaterThan(0);
  });

  it('creates a payment row for valid payment input', () => {
    const customer = createCustomer({ firstName: 'Cara', lastName: 'Reyes' });

    const payment = createPayment({
      customerId: customer.id,
      amount: 250,
      paymentType: 'other',
      method: 'cash',
      paidAtIso: '2026-05-15T11:00:00.000Z'
    });

    expect(payment.paymentId).toBeGreaterThan(0);
  });

  it('creates a sale and decrements stock for product items', () => {
    const customer = createCustomer({ firstName: 'Dino', lastName: 'Lim' });

    const product = createProduct({
      name: 'Protein Shake',
      category: 'Drinks',
      price: 120,
      stockQty: 10,
      lowStockThreshold: 3
    });

    const sale = createSale({
      customerId: customer.id,
      paidAtIso: '2026-05-15T12:00:00.000Z',
      items: [
        {
          productId: product.id,
          itemName: product.name,
          itemType: 'product',
          quantity: 2,
          unitPrice: 120
        }
      ]
    });

    expect(sale.saleId).toBeGreaterThan(0);
    expect(sale.total).toBe(240);

    const updated = listProducts().find((p) => p.id === product.id);
    expect(updated?.stockQty).toBe(8);
  });

  it('uses loyalty free visit once required stamps are reached', () => {
    const customer = createCustomer({ firstName: 'Ella', lastName: 'Mendoza' });
    setManySettings({ 'loyalty.required_stamps': '1' });

    const first = checkInCustomer({
      customerId: customer.id,
      checkinTimeIso: '2026-05-14T08:00:00.000Z'
    });
    expect(first.loyalty.currentStamps).toBe(1);
    expect(first.loyalty.rewardGranted).toBe(true);
    expect(first.paymentRequired).toBe(true);

    const second = checkInCustomer({
      customerId: customer.id,
      checkinTimeIso: '2026-05-15T08:00:00.000Z'
    });
    expect(second.paymentRequired).toBe(false);
    expect(second.amountDue).toBe(0);
    expect(second.loyalty.rewardConsumed).toBe(true);
    expect(second.loyalty.currentStamps).toBe(0);
  });
});
