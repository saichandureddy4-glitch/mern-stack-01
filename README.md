# mern-stack-01

## ExpenseLens — Personal & Team Expense Tracker (MERN Stack)

**ExpenseLens** is a full-stack personal and team expense management web application built with **MongoDB, Express.js, React.js, and Node.js**. It helps individuals and small engineering teams unify personal spending, team expense claims, monthly category budgets, and recurring SaaS/utility renewals in one clean workspace.

> **Assessment Submission:** Software Developer Intern — Frigga Cloud Labs

---

## 1. Problem & Solution

Individuals and growing teams often lose visibility into monthly burn, category drift, and upcoming SaaS or utility renewals across disconnected spreadsheets. **ExpenseLens** solves this by providing:
- Separate **Personal** and **Team** expense scopes in one unified ledger.
- **Role-based team approvals** (`member` submits team claims as `pending`; `admin` reviews and marks `approved` or `reimbursed`).
- **Proactive monthly budgets** with real-time MongoDB aggregations and automatic **80% warning** / **>100% over-budget** alerts.
- **Recurring expense tracking** with one-click **"Log Payment"** that creates a dated transaction and automatically advances `nextDueDate`.

---

## 2. Features & Functionality

- **JWT Authentication & Security**
  - User registration, login, logout, profile preferences (currency, team name), and password updates.
  - Passwords hashed with `bcryptjs`; JWT signed and delivered via both `httpOnly` cookie and Bearer token.
  - Rate-limited auth routes, `helmet` security headers, strict CORS origin checks, and centralized error handling.
- **Interactive Analytics Dashboard**
  - KPI cards: Total Spend (with Month-over-Month delta), Monthly Budget Left, Monthly Recurring Equivalent, and Pending Team Approvals.
  - 6-Month Spending Trend (`AreaChart` comparing Personal vs. Team spend).
  - Category Split (`PieChart` donut with percentage breakdown).
  - Budget Health progress bars and Recent Transactions feed.
- **Expense Ledger (Full CRUD + Export)**
  - Search by title/notes/category, filter by scope (`personal`/`team`), category, and sort by date or amount.
  - Server-side pagination and **CSV Export** with spreadsheet formula-injection neutralization.
- **Monthly Budgets**
  - Set `Overall` or per-category monthly caps for `Personal` or `Team` scopes.
  - Real-time spent vs. limit calculation via MongoDB `$match` + `$group` pipelines.
- **Recurring Bills & Subscriptions**
  - Track `weekly`, `monthly`, `quarterly`, and `yearly` expenses with upcoming due dates.
  - One-click **Log Payment** records a transaction and advances `nextDueDate`.
- **Admin Console (`admin` role only)**
  - Workspace overview, team expense approval/reimbursement queue, and user role management.

---

## 3. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS, Recharts, Axios, Lucide Icons |
| **Backend** | Node.js, Express.js, Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `express-rate-limit` |
| **Database** | MongoDB (MongoDB Atlas or Local MongoDB) |
| **Testing** | Node.js built-in test runner (`node --test`) + Supertest |
| **Deployment** | Vercel (Frontend) + Render (Backend API) + MongoDB Atlas (Database) |

---

## 4. Application Architecture

```mermaid
flowchart LR
    U["React SPA (Vite + Tailwind + Recharts)"] -->|"/api/* (JWT Bearer / Cookie)"| E["Express.js REST API"]
    E -->|"Validation & RBAC Middleware"| C["Controllers (Auth, Expenses, Budgets, Analytics, Admin)"]
    C -->|"Mongoose ODM & Aggregation Pipelines"| M[("MongoDB (Users, Expenses, Budgets)")]
```

### Project Structure

```text
expenselens/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Axios instance & error normalization
│   │   ├── components/         # Layout, Modals, StatCard, ConfirmDialog
│   │   ├── context/            # AuthContext & ToastContext
│   │   ├── pages/              # Dashboard, Expenses, Budgets, Recurring, Admin, Settings, Auth
│   │   └── utils/              # Formatters & constants
│   ├── vercel.json             # SPA rewrite rules for Vercel
│   └── vite.config.js          # Dev proxy (/api -> localhost:5000)
├── server/                     # Express + MongoDB backend
│   ├── src/
│   │   ├── config/             # Environment validation & MongoDB connection
│   │   ├── controllers/        # Route business logic
│   │   ├── middleware/         # JWT auth, RBAC, validation, error handler
│   │   ├── models/             # User, Expense, Budget Mongoose schemas
│   │   ├── routes/             # REST API route definitions
│   │   ├── utils/              # Date math, CSV export, ApiError, asyncHandler
│   │   ├── app.js              # Express app factory
│   │   ├── server.js           # HTTP server entrypoint
│   │   └── seed.js             # Idempotent demo data seeder
│   └── tests/
│       └── api.test.js         # API integration test suite
├── docs/
│   └── CODE0_GUIDE.md          # Checklist for Code0 VS Code Extension tasks
├── render.yaml                 # Render deployment blueprint
└── README.md
```

---

## 5. Setup & Installation Instructions

### Prerequisites
- **Node.js** v18+ (`node -v`)
- **MongoDB** (either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local MongoDB Community Server)

### 1. Clone & Install Dependencies

```bash
git clone <your-github-repo-url>
cd <repo-folder>
npm run install:all
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/expenselens?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

*(For local MongoDB, use `MONGO_URI=mongodb://127.0.0.1:27017/expenselens`.)*

---

## 6. Instructions to Run the Application

### Seed Demo Data (Recommended)
```bash
npm run seed
```
This creates two demo accounts (also available as one-click fill buttons on the Sign In page):
- **Demo Member:** `demo@expenselens.dev` / `Password123!`
- **Demo Admin:** `admin@expenselens.dev` / `Password123!`

### Start Backend & Frontend Locally
Open two terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Frontend (http://localhost:5173)
npm run dev:client
```

### Run Automated API Tests
```bash
npm test
```

### Deploy Live Website (Free Tier)
1. **Database:** Create a free M0 cluster on **MongoDB Atlas**, allow network access, and copy your `MONGO_URI`.
2. **Backend (Render):** Connect this GitHub repo to [Render](https://render.com) using `render.yaml` (root directory `server`, start command `npm start`). Set `MONGO_URI` and `CLIENT_URL` (your Vercel URL).
3. **Frontend (Vercel):** Import this GitHub repo into [Vercel](https://vercel.com) with Root Directory set to `client`. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and deploy.

---

## 7. Screenshots / Demonstration

> **Live Demo URL:** `<Add your Vercel URL here after deployment>`  
> **API Health Check:** `<Add your Render URL here>/api/health`

*(Add screenshots of your Dashboard, Expenses Ledger, Budgets, Recurring Bills, and Admin Console in `docs/screenshots/` and link them here before final submission.)*

---

## 8. AI Development Experience (Code0 VS Code Extension)

> Follow [`docs/CODE0_GUIDE.md`](docs/CODE0_GUIDE.md) in VS Code with the **Code0** extension installed, then replace the placeholders below with your verified observations.

During development, **Code0** was used inside VS Code to accelerate implementation, debugging, and verification while maintaining full independent understanding of every route, schema, and React component.

---

## 9. Specific Tasks Using Code0 (3–5 Documented Activities)

1. **Task 1 — API & Schema Review (`server/src/models/Expense.js` & `Budget.js`)**
   - *How Code0 helped:* `<Document what prompt/action you ran in Code0>`
   - *Independently verified:* `<Document how you tested indexes, validation errors, and MongoDB documents>`
   - *Final outcome:* `<Result>`
2. **Task 2 — Recurring Payment Advancement (`server/src/controllers/expenseController.js`)**
   - *How Code0 helped:* `<Document how Code0 assisted with logRecurringPayment / dateUtils>`
   - *Independently verified:* `<Verified via POST /api/expenses/:id/log-payment and unit/API tests>`
   - *Final outcome:* `<Result>`
3. **Task 3 — Dashboard Analytics Aggregation (`server/src/controllers/analyticsController.js`)**
   - *How Code0 helped:* `<Document how Code0 assisted with $match/$group pipelines>`
   - *Independently verified:* `<Cross-checked dashboard totals against seeded database records>`
   - *Final outcome:* `<Result>`
4. **Task 4 — Frontend Component & Error Handling (`client/src/pages/ExpensesPage.jsx`)**
   - *How Code0 helped:* `<Document how Code0 helped refine filters/pagination or error states>`
   - *Independently verified:* `<Tested search, sorting, CSV export, and delete confirmation in browser>`
   - *Final outcome:* `<Result>`

---

## Known Limitations
- Password reset via email (SMTP) is not included; users can change their password from Settings while signed in.
- Multi-currency conversion is display-based per user profile rather than live FX conversion across mixed currencies.
- Uploaded receipt images/attachments are not stored in object storage in this version (notes field is used for invoice references).
