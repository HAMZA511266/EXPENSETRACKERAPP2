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
        └── config/                  # Stripe config, DB connection
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (LTS)
- npm or yarn
- MongoDB instance (local or Atlas)
- Expo Go app on your phone (for testing) or Android Studio / Xcode for emulators
- A Stripe account (test mode is fine) for Pro subscription features

### Backend Setup

```bash
cd ExpenseTrackerApp2-BACKEND/backend
npm install
```

Create a `.env` file in the backend root:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_MONTHLY=price_...
STRIPE_PRICE_ID_YEARLY=price_...
BACKEND_PUBLIC_URL=http://localhost:5000
```

Run the server:

```bash
npm start
```

### Frontend Setup

```bash
cd ExpenseTrackerApp2-FRONTEND
npm install
```

Update `api/api.js` with your backend's address:

```js
// Physical device (Expo Go) → your PC's LAN IP
const BASE_URL = 'http://192.168.x.x:5000/api';

// Android emulator → 'http://10.0.2.2:5000/api'
// iOS Simulator (macOS)   → 'http://localhost:5000/api'
```

Run the app:

```bash
npx expo start
```

Scan the QR code with Expo Go, or press `a` / `i` to launch on an emulator.

---

## 💳 Testing Stripe Payments

Use Stripe's test card numbers in Checkout:

| Card Number | Result |
|---|---|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 0002` | ❌ Declined |
| `4000 0000 0000 9995` | ❌ Insufficient funds |

Use any future expiry date, any 3-digit CVC, and any ZIP.

To receive webhook events locally, use the [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

---

## 📄 License

This project is for personal/educational use. Add your preferred license here (MIT, etc.) if you plan to open-source it.

---

## 🤝 Contributing

This is currently a personal project. Feel free to fork and adapt it for your own use.
