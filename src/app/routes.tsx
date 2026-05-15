import { createHashRouter } from 'react-router-dom';

import { AppShell } from '../components/layout/AppShell';
import { DashboardPage } from '../pages/DashboardPage';
import { QuickCheckInPage } from '../pages/QuickCheckInPage';
import { CustomersPage } from '../pages/CustomersPage';
import { CustomerProfilePage } from '../pages/CustomerProfilePage';
import { MembershipsPage } from '../pages/MembershipsPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { LoyaltyPage } from '../pages/LoyaltyPage';
import { InstructorsPage } from '../pages/InstructorsPage';
import { ReportsPage } from '../pages/ReportsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CashierPage } from '../pages/CashierPage';

export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'check-in', element: <QuickCheckInPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:customerId', element: <CustomerProfilePage /> },
      { path: 'memberships', element: <MembershipsPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'loyalty', element: <LoyaltyPage /> },
      { path: 'instructors', element: <InstructorsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'cashier', element: <CashierPage /> },
      { path: 'settings', element: <SettingsPage /> }
    ]
  }
]);
