# 💸 SpendWise

A full-stack personal finance app built with **React Native (Expo)** and a **Node.js / Express / MongoDB** backend. Track expenses and income, manage subscriptions, set savings goals, monitor budgets, and unlock Pro features via Stripe — all wrapped in a polished, gamified UI with full dark/light mode support.

---

## ✨ Features

### 💰 Expense & Income Tracking
- Log expenses or earned income with categories, emojis, and custom dates
- Filter and search transactions by Day / Week / Month / Year
- Edit or delete any transaction
- Grouped, chronological transaction history

### 🔄 Subscriptions
- Built-in catalog of 25+ popular services (Netflix, Spotify, ChatGPT, Figma, Notion, and more) with brand icons
- Add custom subscriptions with your own name, price, billing cycle, and color
- Track due dates, mark subscriptions as paid, and auto-roll the due date forward
- Overdue payment indicators

### 🎯 Goals
- Create savings goals with a target amount, icon, and deadline
- Transfer funds from your balance directly into a goal
- Track progress with live percentage completion

### 📊 Analytics
- Budget health gauge with status labels (Excellent → Over Budget)
- Category spending breakdown with a stacked bar + legend
- Spending trend chart (daily granularity for Month view, per-unit for other periods)
- Period-over-period comparison (this week/month/year vs. last)

### 🏆 Gamification
- Points and badges for logging expenses, creating goals, and other milestones
- Level progression system with XP bar
- "Spending Personality" — a dynamic label (Critical Zone → Money Master) based on your savings rate

### 🌍 Multi-Currency Support
- Choose your display currency from a searchable list
- All amounts convert live from the app's base currency (PKR) using stored exchange rates

### 📤 Export Reports
- Export transactions as **CSV** or **PDF**
- PDF reports include totals, category breakdowns, and clean styling
- Available on Dashboard (monthly), Analytics (per period), Transactions (filtered), and Profile (all-time)

### 👑 SpendWise Pro (Stripe)
- Monthly / yearly subscription tiers
- Real Stripe Checkout, opened via an in-app browser (no native SDK — works fully in Expo Go)
- Deep-link redirect back into the app on completion — no manual "return to app" step
- Server-verified Pro status via Stripe webhooks

### 🔐 Auth
- Email/password sign-up and sign-in
- Mock social sign-in (Google / Apple) for demo purposes
- JWT-based sessions with offline caching for instant app launch

### 🎨 Polish
- Full dark mode / light mode theming throughout
- Custom rounded, theme-aware alert dialogs (replacing the native `Alert.alert`)
- Smooth animated UI elements (progress bars, gauges, rotating tips)

---

---

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Mobile Frontend | React Native (Expo) |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Authentication | JWT (JSON Web Token) |
| Charts & Analytics | React Native Chart Libraries |
| API Testing | Postman |
| Payments | Stripe (Checkout Sessions + Webhooks) |

---

## 📡 API Endpoints

All routes are prefixed with `/api` (e.g. `http://localhost:5000/api/auth/login`). Routes marked 🔒 require a `Authorization: Bearer <token>` header — the app handles this automatically once you're logged in.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create a new account → returns `{user, token}` |
| POST | `/auth/login` | Log in with email/password → returns `{user, token}` |
| GET 🔒 | `/auth/me` | Get the logged-in user (includes currency, budgets, points, badges, streak) |
| POST | `/auth/forgot-password` | Request a password reset code |
| POST | `/auth/reset-password` | Reset password using the emailed code |
| POST | `/auth/mock-social` | Mock "Continue with Google/Apple" sign-in (demo only, email-only, no password check) |

### Expenses 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/expenses` | List all expenses/income for the logged-in user |
| POST | `/expenses` | Add a new expense or income entry |
| PUT | `/expenses/:id` | Update an existing entry |
| DELETE | `/expenses/:id` | Delete an entry |

### Goals 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/goals` | List all savings goals |
| POST | `/goals` | Create a new goal |
| PUT | `/goals/:id` | Update a goal |
| DELETE | `/goals/:id` | Delete a goal |
| PATCH | `/goals/:id/contribute` | Transfer funds into a goal's saved amount |

### Subscriptions 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/subscriptions` | List all tracked subscriptions |
| POST | `/subscriptions` | Add a subscription (from the catalog or custom) |
| PUT | `/subscriptions/:id` | Update a subscription |
| DELETE | `/subscriptions/:id` | Remove a subscription |
| PATCH | `/subscriptions/:id/pay` | Mark a subscription as paid — rolls the due date forward and logs an expense |

### Users / Profile 🔒
| Method | Endpoint | Description |
|---|---|---|
| PUT | `/users/profile` | Update profile fields (name, email, points, badges, streak, etc.) |
| PUT | `/users/currency` | Change display currency |
| PUT | `/users/budgets` | Update monthly/category budgets |
| GET | `/users/summary` | Server-computed dashboard totals (spent, remaining, per-category) |

### Payments (Stripe)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/payments/create-checkout-session` | 🔒 | Creates a Stripe Checkout Session for the `monthly`/`yearly` Pro tier, returns `{url}` |
| GET | `/payments/status` | 🔒 | Returns the user's current `isPro` / `proTier` / `proSince` |
| POST | `/payments/webhook` | Public — Stripe only | Receives `checkout.session.completed` and subscription update/delete events to activate/deactivate Pro |
| GET | `/payments/success` | Public | Fallback confirmation page (used only if the app didn't send a deep-link `redirectUrl`) |
| GET | `/payments/cancel` | Public | Fallback cancellation page (same fallback case as above) |

> All API calls in the frontend go through a single service layer (`api/api.js`) — screens never call `fetch()` directly, they call context actions (`actions.addExpense(...)`, etc.), which call these endpoints.

---

## 🛠 Tech Stack

**Frontend**
- React Native + Expo
- `react-native-svg` for custom vector icons
- `expo-linear-gradient` for gradient UI elements
- `expo-print` + `expo-sharing` + `expo-file-system` for CSV/PDF export
- `expo-web-browser` + `expo-linking` for Stripe Checkout + deep linking
- AsyncStorage for offline caching + JWT storage

**Backend**
- Node.js + Express
- MongoDB (via Mongoose)
- JWT authentication
- Stripe (Checkout Sessions + Webhooks)

---

## 📁 Project Structure

```
SPENDWISE/
├── ExpenseTrackerApp2-FRONTEND/       # Expo React Native app
│   ├── screens/                      # Dashboard, Analytics, Goals, Transactions, Profile, Auth
│   ├── components/                   # Shared components (RoundedAlert, ProUpgradeModal, etc.)
│   ├── context/                      # AppContext (global state, API calls)
│   ├── api/                          # api.js — API service layer
│   ├── utils/                        # Theme, ScreenWrapper, exportUtils
│   └── data/                         # Mock data (categories, currencies, FAQ, etc.)
│
└── ExpenseTrackerApp2-BACKEND/
    └── backend/
        ├── controllers/              # Route logic (auth, expenses, goals, payments, etc.)
        ├── models/                   # Mongoose schemas (User, etc.)
        ├── routes/                   # Express routers
        ├── middleware/               # Auth middleware
        ├── config/                   # Stripe config, DB connection
        └── .env.example              # Template for your own .env — see setup below
```

---

## ✅ What You Need Before You Start

| Requirement | Why | Where to get it |
|---|---|---|
| **Node.js** (LTS, v18+) | Runs both frontend and backend | [nodejs.org](https://nodejs.org) |
| **npm** (comes with Node) | Installs dependencies | included with Node.js |
| **Git** | To clone this repo | [git-scm.com](https://git-scm.com) |
| **Expo Go app** (on your phone) | Run the frontend without needing Xcode/Android Studio | App Store / Google Play |
| **MongoDB Atlas account** (free tier) | Your own database — this project does **not** ship with one | [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) |
| **Stripe account** (free, test mode) | Only needed to test the Pro/payment features | [stripe.com](https://stripe.com) |
| *(Optional)* Android Studio / Xcode | Only if you'd rather use an emulator than a physical phone | — |

> 💡 You do **not** need the original developer's database, secrets, or Stripe account. Everyone who runs this project sets up their own — that's the whole point of the `.env` file being kept out of the repo (see below).

---

## 🚀 Setup Guide

### 1. Clone the repo

```bash
git clone https://github.com/HAMZA511266/EXPENSETRACKERAPP2.git
cd EXPENSETRACKERAPP2
```

### 2. Backend setup

```bash
cd ExpenseTrackerApp2-BACKEND/backend
npm install
```

**Create your own `.env` file from the provided template** — this repo intentionally does **not** include a real `.env` (it holds secrets that must never be shared or committed). Instead, it ships `.env.example`, which lists every variable name you need with no real values filled in:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Now open the new `.env` and fill in your **own** values:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_MONTHLY=price_...
STRIPE_PRICE_ID_YEARLY=price_...
BACKEND_PUBLIC_URL=http://localhost:5000
```

How to get each value:
- **`MONGODB_URI`** — create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas), create a database user, allow your IP (or `0.0.0.0/0` for dev), then copy the connection string from **Connect → Drivers**. Add your database name before the `?`, e.g. `.../spendwise?retryWrites=true...`.
- **`JWT_SECRET`** — any long random string. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **`STRIPE_*` keys** — from your [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys) (test mode). Create two recurring Prices (monthly + yearly) under Products, and use the Stripe CLI locally to get a webhook secret (see below).
- **`PORT`** / **`BACKEND_PUBLIC_URL`** — safe to leave as shown above unless port `5000` is already in use on your machine.

⚠️ **Never commit your real `.env` file.** Make sure `.gitignore` includes `.env` before you push anything.

Start the backend:

```bash
npm run dev
```

You should see:
```
🚀 Server running on http://localhost:5000
```

### 3. Frontend setup

```bash
cd ExpenseTrackerApp2-FRONTEND
npm install
```

Open `api/api.js` and set `BASE_URL` to match **your own machine's** address:

```js
// Physical device via Expo Go → your PC's LAN IP (same Wi-Fi as your phone)
const BASE_URL = 'http://192.168.x.x:5000/api';

// Android Studio emulator → 
const BASE_URL = 'http://10.0.2.2:5000/api';

// iOS Simulator (macOS only) → 
const BASE_URL = 'http://localhost:5000/api';
```

> Find your LAN IP with `ipconfig` (Windows) or `ifconfig`/`ip a` (macOS/Linux) — it's usually the same IP shown by Metro when you run `expo start` (e.g. `exp://192.168.1.15:8081`).

Start the app:

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app on your phone, or press `a` / `i` in the terminal to launch on an emulator.

---

## 💳 Testing Stripe Payments

Use Stripe's test card numbers on the Checkout page:

| Card Number | Result |
|---|---|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 0002` | ❌ Declined |
| `4000 0000 0000 9995` | ❌ Insufficient funds |

Use any future expiry date, any 3-digit CVC, and any ZIP code.

To receive webhook events locally, run the [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

This prints a webhook signing secret (`whsec_...`) — put that in your `.env` as `STRIPE_WEBHOOK_SECRET`.

---

## 🔒 Security Notes

- `.env` files are **git-ignored** on purpose — they contain real database credentials, auth secrets, and Stripe keys
- Only `.env.example` (a template with no real values) is committed, so anyone cloning the repo knows exactly what variables they need to fill in themselves
- Never share your `.env` contents in chat, screenshots, or commits — if a secret is ever exposed, rotate it immediately (regenerate the MongoDB user password, JWT secret, and Stripe keys)

---

## 📄 License

This project is for personal/educational use. Add your preferred license here (MIT, etc.) if you plan to open-source it.

---

## 🤝 Contributing

This is currently a personal project. Feel free to fork and adapt it for your own use.
