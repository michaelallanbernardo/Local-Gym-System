# React Page Wireframes

## DashboardPage

- Sections: KPI cards, attendance trend chart, revenue trend chart, expiring memberships list, quick actions.
- Components: `KpiCard`, `TrendChart`, `ExpiringList`, `QuickActionButton`.
- State: `{ snapshot, trendRange, loading }`.
- Actions: refresh snapshot, open check-in, open renewals.

## QuickCheckInPage

- Sections: customer search, customer quick info, visit decision panel, instructor selector, payment prompt.
- Components: `CustomerSearchInput`, `CustomerBadge`, `LoyaltyStampBar`, `VisitDecisionPanel`, `CheckInResultModal`.
- State: `{ query, selectedCustomer, loyaltyCard, eligibleFreeVisit, selectedInstructor, submitting }`.
- Actions: search customer, check in, confirm free visit, create payment.

## CustomersPage

- Sections: search + filters, customer table, create customer drawer.
- Components: `CustomerTable`, `CustomerFormDrawer`, `StatusFilter`.
- State: `{ customers, search, statusFilter, pagination, loading }`.
- Actions: add customer, update customer, open profile.

## CustomerProfilePage

- Sections: profile summary, tabs (attendance, payments, loyalty, memberships), action bar.
- Components: `ProfileHeader`, `TabPanel`, `AttendanceTable`, `PaymentTable`, `LoyaltyTimeline`.
- State: `{ customer, activeTab, attendanceRows, paymentRows, loyaltyRows, memberships }`.
- Actions: check in customer, renew membership, add payment.

## MembershipsPage

- Sections: active memberships table, expiring soon table, renewal form.
- Components: `MembershipTable`, `ExpiryBadge`, `RenewMembershipForm`.
- State: `{ activeRows, expiringRows, selectedCustomer, selectedPlan, renewalDate }`.
- Actions: renew membership, cancel membership.

## PaymentsPage

- Sections: daily cash log, payment entry form, method breakdown.
- Components: `PaymentForm`, `PaymentsTable`, `MethodPieChart`.
- State: `{ payments, dateFilter, totals, creating }`.
- Actions: post payment, print daily summary.

## LoyaltyPage

- Sections: loyalty customer list, stamp progress, transaction history.
- Components: `StampProgressCard`, `LoyaltyLedgerTable`, `RewardQueueList`.
- State: `{ loyaltyRows, selectedCustomer, historyRows }`.
- Actions: adjust stamp (admin), mark free visit used.

## InstructorsPage

- Sections: instructor list, create/edit form, sessions summary.
- Components: `InstructorForm`, `InstructorTable`, `SessionCountCard`.
- State: `{ instructors, selectedInstructor, sessionsByRange }`.
- Actions: create/update instructor, deactivate instructor.

## ReportsPage

- Sections: date range filters, attendance report table, revenue report table, export actions.
- Components: `DateRangeFilter`, `ReportTable`, `ExportButtons`.
- State: `{ from, to, reportType, rows, generating }`.
- Actions: generate report, export CSV/PDF.

## SettingsPage

- Sections: gym details, pricing setup, loyalty rules, backup/restore.
- Components: `SettingsForm`, `LoyaltyRuleForm`, `BackupActions`.
- State: `{ settings, dirty, saving }`.
- Actions: save settings, backup DB, restore DB.
