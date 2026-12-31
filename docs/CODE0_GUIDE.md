# Code0 VS Code Extension — Verification & Documentation Guide

Frigga Cloud Labs evaluates **AI tool usage (15%)** and **Independent understanding (5%)**. Do not fabricate Code0 usage — run these 4 real, quick activities inside VS Code with **Code0** installed, verify each change yourself, and paste your real notes into `README.md`.

## Setup
1. Open this folder in VS Code.
2. Install **Code0** from the VS Code Marketplace: `frigga.code0`.
3. Sign in / configure Code0 in VS Code.

## 4 Recommended Code0 Activities

### 1. Codebase Understanding & Schema Check
- Open `server/src/models/Expense.js` and `server/src/models/Budget.js`.
- Ask Code0 to explain the compound indexes and how duplicate monthly budgets are prevented.
- **Verify independently:** Run `npm run seed` and inspect the collections in MongoDB Compass or `mongosh`.

### 2. Backend Logic & Edge-Case Review
- Open `server/src/controllers/expenseController.js` (`logRecurringPayment`).
- Ask Code0 to review edge cases when `nextDueDate` is missing or when a non-owner tries to log a payment.
- **Verify independently:** Run `npm test` and confirm the `log-payment` test passes.

### 3. Frontend Enhancement (Make It Yours!)
- Open `client/src/pages/DashboardPage.jsx` or `client/src/pages/ExpensesPage.jsx`.
- Use Code0 to customize a feature according to your own planning (for example: add a payment-method filter dropdown, or add a monthly export button, or customize categories/colors).
- **Verify independently:** Test the UI change live at `http://localhost:5173`.

### 4. Test Generation / Debugging
- Open `server/tests/api.test.js`.
- Ask Code0 to suggest one additional test case (e.g., testing `PATCH /api/auth/profile` or `DELETE /api/budgets/:id`) and add it.
- **Verify independently:** Run `npm test` and confirm all tests pass.
