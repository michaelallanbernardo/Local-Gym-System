// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppShell } from '../../src/components/layout/AppShell';

const dashboardSnapshot = {
  todayCheckins: 5,
  todayCustomers: 4,
  todayDaily: 2,
  todayMonthly: 2,
  todayRevenue: 1200,
  activeMonthlyMembers: 8,
  expiringIn7Days: 1,
  productsSoldToday: 3,
  freeLoyaltyClaimsToday: 0
};

describe('renderer smoke', () => {
  it('renders app shell and dashboard route', async () => {
    window.gymApi = {
      customers: {
        list: async () => [],
        create: async () => ({ id: 1, firstName: 'A', lastName: 'B' }),
        update: async (payload) => payload,
        getById: async () => null
      },
      instructors: {
        list: async () => [],
        create: async () => ({ id: 1, name: 'Coach' }),
        update: async (payload) => payload
      },
      settings: {
        getAll: async () => ({}),
        setMany: async (payload) => ({ updated: Object.keys(payload).length })
      },
      attendance: {
        checkIn: async () => {
          throw new Error('not used in smoke test');
        },
        listByDate: async () => [],
        listByRange: async () => [],
        listByCustomer: async () => []
      },
      memberships: {
        renew: async () => ({ membershipId: 1, endDate: '2026-05-30', amountDue: 1000 }),
        getActiveByCustomer: async () => null,
        listExpiring: async () => []
      },
      payments: {
        create: async () => ({ paymentId: 1 }),
        listByDate: async () => [],
        listByCustomer: async () => []
      },
      loyalty: {
        getCard: async () => null,
        history: async () => []
      },
      dashboard: {
        snapshot: async () => dashboardSnapshot
      },
      products: {
        list: async () => [],
        create: async () => ({ id: 1, name: 'Item', price: 0, stockQty: 0, lowStockThreshold: 0 }),
        update: async (payload) => payload,
        lowStock: async () => []
      },
      sales: {
        create: async () => ({ saleId: 1, total: 0 }),
        listByDate: async () => [],
        listItemsBySale: async () => [],
        monthlySummary: async () => ({
          month: '2026-05',
          totalRevenue: 0,
          topProducts: [],
          peakHours: [],
          topCustomers: []
        })
      }
    };

    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <AppShell />,
          children: [{ index: true, element: <div>Dashboard</div> }]
        }
      ],
      { initialEntries: ['/'] }
    );

    render(<RouterProvider router={router} />);

    expect(screen.getByText('Aquino Fitness Gym System')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open sidebar menu' })).toBeInTheDocument();
  });
});
