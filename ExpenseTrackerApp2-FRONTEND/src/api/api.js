// api.js
// ─── SpendWise API service layer ─────────────────────────────────────────────
// Every network call in the app goes through this file. Screens never call
// fetch() directly — they call context actions, which call these functions.
//
// ⚠️ BASE_URL — pick the right one for how you're running the app:
//   Physical device (Expo Go)  → 'http://<your-PC-LAN-IP>:5000/api'
//                                 e.g. 'http://192.168.1.12:5000/api'
//                                 (phone and PC must be on the same Wi-Fi)
//   Android Studio emulator    → 'http://10.0.2.2:5000/api'
//   iOS Simulator (macOS only) → 'http://localhost:5000/api'
//
// You're testing on a physical phone via Expo Go, so use your PC's LAN IP —
// the same one Metro printed when you ran `npx expo start`
// (exp://192.168.1.15:8081 → the IP part is 192.168.1.15).

import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'http://192.168.1.12:5000/api'; // ← replace with YOUR PC's current LAN IP

const TOKEN_KEY = 'spendwise_token'; // JWT stored on-device between launches

// ─── Token helpers ───────────────────────────────────────────────────────────
export const saveToken  = (token) => AsyncStorage.setItem(TOKEN_KEY, token);
export const getToken   = ()      => AsyncStorage.getItem(TOKEN_KEY);
export const clearToken = ()      => AsyncStorage.removeItem(TOKEN_KEY);

// ─── Core request wrapper ────────────────────────────────────────────────────
// Handles: JSON headers, Bearer token injection, error normalisation.
// Throws an Error with a readable .message on any non-2xx response, so callers
// can do try/catch and show err.message in an Alert.
async function request(path, {method = 'GET', body} = {}) {
  const token = await getToken();

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
    },
    ...(body ? {body: JSON.stringify(body)} : {}),
  });

  let data = null;
  try { data = await res.json(); } catch (_) { /* empty body is fine */ }

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${res.status})`);
  }
  return data;
}

// ─── api object ───────────────────────────────────────────────────────────────
// Every function here returns the UNWRAPPED data — e.g. getExpenses() resolves
// to the array itself, not {expenses: [...]}. This matches exactly what your
// backend controllers actually send back (checked against the real routes).
export const api = {
  // ── Auth ───────────────────────────────────────────────────────────────────
  // POST /auth/register {name,email,password} → {user, token}
  register: (name, email, password) =>
    request('/auth/register', {method: 'POST', body: {name, email, password}}),

  // POST /auth/login {email,password} → {user, token}
  login: (email, password) =>
    request('/auth/login', {method: 'POST', body: {email, password}}),

  // GET /auth/me → {user}  (user already includes currency, budgets, points, badges, streak)
  getMe: () => request('/auth/me').then(d => d.user),

  // POST /auth/forgot-password {email} → {message}  (always generic, see backend)
  forgotPassword: (email) =>
    request('/auth/forgot-password', {method: 'POST', body: {email}}),

  // POST /auth/reset-password {email,code,newPassword} → {message}
  resetPassword: (email, code, newPassword) =>
    request('/auth/reset-password', {method: 'POST', body: {email, code, newPassword}}),

  // POST /auth/mock-social {name, email} → {user, token}
  // Backs the mock "Continue with Google/Apple" sheet — email-only,
  // no password check, matching how real social sign-in actually behaves.
  mockSocialAuth: (name, email) =>
    request('/auth/mock-social', {method: 'POST', body: {name, email}}),

  // ── Payments (Pro subscription) ──────────────────────────────────────────────
  // tier: 'monthly' | 'yearly' → {url} — a Stripe-hosted Checkout page to open
  // in an in-app browser (no native Stripe SDK, so no dev-build requirement).
  // redirectUrl is the app's deep link (Linking.createURL('payment-complete'),
  // built in ProUpgradeModal) — forwarded so the backend can set it as the
  // Checkout Session's success_url instead of its own server-rendered page,
  // letting Stripe hand control back to the app after payment.
  createCheckoutSession: (tier, redirectUrl) =>
    request('/payments/create-checkout-session', {method: 'POST', body: {tier, redirectUrl}}),
  getProStatus: () => request('/payments/status'),

  // ── Expenses ────────────────────────────────────────────────────────────────
  getExpenses:   ()        => request('/expenses').then(d => d.expenses),
  addExpense:    (expense) => request('/expenses', {method: 'POST', body: expense}).then(d => d.expense),
  updateExpense: (expense) => request(`/expenses/${expense.id}`, {method: 'PUT', body: expense}).then(d => d.expense),
  deleteExpense: (id)      => request(`/expenses/${id}`, {method: 'DELETE'}),

  // ── Goals ───────────────────────────────────────────────────────────────────
  getGoals:   ()     => request('/goals').then(d => d.goals),
  addGoal:    (goal) => request('/goals', {method: 'POST', body: goal}).then(d => d.goal),
  updateGoal: (goal) => request(`/goals/${goal.id}`, {method: 'PUT', body: goal}).then(d => d.goal),
  deleteGoal: (id)   => request(`/goals/${id}`, {method: 'DELETE'}),
  contributeToGoal: (id, amount) =>
    request(`/goals/${id}/contribute`, {method: 'PATCH', body: {amount}}).then(d => d.goal),

  // ── Subscriptions ───────────────────────────────────────────────────────────
  getSubscriptions:    ()     => request('/subscriptions').then(d => d.subscriptions),
  addSubscription:     (sub)  => request('/subscriptions', {method: 'POST', body: sub}).then(d => d.subscription),
  updateSubscription:  (sub)  => request(`/subscriptions/${sub.id}`, {method: 'PUT', body: sub}).then(d => d.subscription),
  deleteSubscription:  (id)   => request(`/subscriptions/${id}`, {method: 'DELETE'}),
  markSubscriptionPaid:(id)   => request(`/subscriptions/${id}/pay`, {method: 'PATCH'}).then(d => d.subscription),

  // ── Profile ─────────────────────────────────────────────────────────────────
  // PUT /users/profile → accepts any subset of {name,email,phone,location,bio,points,badges,streak,isNewUser}
  updateProfile: (partial) => request('/users/profile', {method: 'PUT', body: partial}).then(d => d.user),

  // PUT /users/currency → {code, symbol, rate, name, flag}
  updateCurrency: (currency) => request('/users/currency', {method: 'PUT', body: currency}).then(d => d.currency),

  // PUT /users/budgets → {budgets: {...}}
  updateBudgets: (budgets) => request('/users/budgets', {method: 'PUT', body: {budgets}}).then(d => d.budgets),

  // ── Dashboard ───────────────────────────────────────────────────────────────
  // GET /users/summary → server-computed totals (income, spent, balance, per-category)
  getSummary: () => request('/users/summary'),
};