import type {
  CheckInInput,
  CreatePaymentInput,
  CreateSaleInput,
  Customer,
  Instructor,
  PaymentMethod,
  PaymentType,
  RenewMembershipInput,
  Product,
  SaleItemInput
} from '../../shared/types/ipc-contracts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid ${field}: expected non-empty string.`);
  }
  return value.trim();
}

function asOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${field}: expected string.`);
  }
  return value;
}

function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid ${field}: expected number.`);
  }
  return value;
}

function asPositiveInt(value: unknown, field: string): number {
  const n = asNumber(value, field);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`Invalid ${field}: expected positive integer.`);
  }
  return n;
}

function asNonNegativeInt(value: unknown, field: string): number {
  const n = asNumber(value, field);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`Invalid ${field}: expected non-negative integer.`);
  }
  return n;
}

function asEnum<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new Error(`Invalid ${field}: expected one of ${allowed.join(', ')}.`);
  }
  return value as T;
}

export function parseCustomerCreateInput(payload: unknown): Omit<Customer, 'id'> {
  if (!isRecord(payload)) throw new Error('Invalid customer payload.');
  return {
    firstName: asString(payload.firstName, 'firstName'),
    lastName: asString(payload.lastName, 'lastName'),
    phone: asOptionalString(payload.phone, 'phone'),
    address: asOptionalString(payload.address, 'address'),
    birthdate: asOptionalString(payload.birthdate, 'birthdate')
  };
}

export function parseCustomerUpdateInput(payload: unknown): Customer {
  if (!isRecord(payload)) throw new Error('Invalid customer payload.');
  return {
    id: asPositiveInt(payload.id, 'id'),
    ...parseCustomerCreateInput(payload)
  };
}

export function parseInstructorCreateInput(payload: unknown): Omit<Instructor, 'id'> {
  if (!isRecord(payload)) throw new Error('Invalid instructor payload.');
  const rateType =
    payload.rateType === undefined || payload.rateType === null
      ? undefined
      : asEnum(payload.rateType, 'rateType', ['per_session', 'fixed'] as const);

  return {
    name: asString(payload.name, 'name'),
    phone: asOptionalString(payload.phone, 'phone'),
    rateType
  };
}

export function parseInstructorUpdateInput(payload: unknown): Instructor {
  if (!isRecord(payload)) throw new Error('Invalid instructor payload.');
  return {
    id: asPositiveInt(payload.id, 'id'),
    ...parseInstructorCreateInput(payload)
  };
}

export function parseCheckInInput(payload: unknown): CheckInInput {
  if (!isRecord(payload)) throw new Error('Invalid check-in payload.');
  const forceVisitType =
    payload.forceVisitType === undefined || payload.forceVisitType === null
      ? undefined
      : asEnum(payload.forceVisitType, 'forceVisitType', [
          'daily',
          'monthly',
          'daily_with_instructor',
          'monthly_with_instructor'
        ] as const);

  return {
    customerId: asPositiveInt(payload.customerId, 'customerId'),
    checkinTimeIso: asString(payload.checkinTimeIso, 'checkinTimeIso'),
    instructorId:
      payload.instructorId === undefined || payload.instructorId === null
        ? undefined
        : asPositiveInt(payload.instructorId, 'instructorId'),
    note: asOptionalString(payload.note, 'note'),
    forceVisitType
  };
}

export function parseRenewMembershipInput(payload: unknown): RenewMembershipInput {
  if (!isRecord(payload)) throw new Error('Invalid renew membership payload.');
  return {
    customerId: asPositiveInt(payload.customerId, 'customerId'),
    planId: asPositiveInt(payload.planId, 'planId'),
    startDate: asString(payload.startDate, 'startDate')
  };
}

export function parseCreatePaymentInput(payload: unknown): CreatePaymentInput {
  if (!isRecord(payload)) throw new Error('Invalid payment payload.');
  return {
    customerId: asPositiveInt(payload.customerId, 'customerId'),
    amount: asNumber(payload.amount, 'amount'),
    paymentType: asEnum<PaymentType>(payload.paymentType, 'paymentType', [
      'daily_fee',
      'monthly_fee',
      'instructor_fee',
      'other'
    ] as const),
    method: asEnum<PaymentMethod>(payload.method, 'method', ['cash', 'gcash', 'bank'] as const),
    paidAtIso: asString(payload.paidAtIso, 'paidAtIso'),
    membershipId:
      payload.membershipId === undefined || payload.membershipId === null
        ? undefined
        : asPositiveInt(payload.membershipId, 'membershipId'),
    attendanceId:
      payload.attendanceId === undefined || payload.attendanceId === null
        ? undefined
        : asPositiveInt(payload.attendanceId, 'attendanceId')
  };
}

function parseSaleItemInput(payload: unknown): SaleItemInput {
  if (!isRecord(payload)) throw new Error('Invalid sale item payload.');
  return {
    productId:
      payload.productId === undefined || payload.productId === null
        ? undefined
        : asPositiveInt(payload.productId, 'productId'),
    itemName: asString(payload.itemName, 'itemName'),
    itemType: asEnum(payload.itemType, 'itemType', ['gym_session', 'product', 'other'] as const),
    quantity: asPositiveInt(payload.quantity, 'quantity'),
    unitPrice: asNumber(payload.unitPrice, 'unitPrice')
  };
}

export function parseCreateSaleInput(payload: unknown): CreateSaleInput {
  if (!isRecord(payload)) throw new Error('Invalid sale payload.');
  const rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Invalid items: expected non-empty array.');
  }

  return {
    customerId:
      payload.customerId === undefined || payload.customerId === null
        ? undefined
        : asPositiveInt(payload.customerId, 'customerId'),
    attendanceId:
      payload.attendanceId === undefined || payload.attendanceId === null
        ? undefined
        : asPositiveInt(payload.attendanceId, 'attendanceId'),
    paidAtIso: asString(payload.paidAtIso, 'paidAtIso'),
    items: rawItems.map(parseSaleItemInput)
  };
}

export function parseProductCreateInput(payload: unknown): Omit<Product, 'id'> {
  if (!isRecord(payload)) throw new Error('Invalid product payload.');
  return {
    name: asString(payload.name, 'name'),
    category: asOptionalString(payload.category, 'category'),
    price: asNumber(payload.price, 'price'),
    stockQty: asNonNegativeInt(payload.stockQty, 'stockQty'),
    lowStockThreshold: asNonNegativeInt(payload.lowStockThreshold, 'lowStockThreshold')
  };
}

export function parseProductUpdateInput(payload: unknown): Product {
  if (!isRecord(payload)) throw new Error('Invalid product payload.');
  return {
    id: asPositiveInt(payload.id, 'id'),
    ...parseProductCreateInput(payload)
  };
}

export function parseSettingsPayload(payload: unknown): Record<string, string> {
  if (!isRecord(payload)) throw new Error('Invalid settings payload.');
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value !== 'string') {
      throw new Error(`Invalid setting value for key "${key}": expected string.`);
    }
    out[key] = value;
  }
  return out;
}
