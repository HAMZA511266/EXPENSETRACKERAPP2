// AppContext.js  (Step 5 — API-wired version, corrected)
// Global state management for SpendWise using React Context + useReducer.
//
// WHAT CHANGED vs the AsyncStorage-only version:
//   • Auth, expenses, goals, budgets, and gamification now live on the SERVER.
//   • AsyncStorage is demoted to two jobs: (1) storing the JWT token,
//     (2) caching the last-known state so the app opens instantly offline.
//   • registeredUsers is GONE — the backend's users collection is the database now.
//   • Screens should stop calling dispatch() for data mutations and call the
//     async action functions exposed here instead (actions.addExpense, etc.).
//     dispatch is still exported for UI-only actions (SET_THEME etc.).

import React, {createContext, useContext, useReducer, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {api, saveToken, getToken, clearToken} from '../api/api';

const AppContext = createContext();

// ─── Zero budgets — canonical key list, still useful as a client-side guard ──
const ZERO_BUDGETS = {
  monthly: 0, food: 0, transport: 0, entertainment: 0, shopping: 0,
  health: 0, education: 0, utilities: 0, savings: 0, other: 0,
};

// ─── Initial state ───────────────────────────────────────────────────────────
const initialState = {
  isLoading:  true,    // true while we check the stored token on launch
  isNewUser:  true,
  user:       null,

  isDarkMode: true,     // device-only preference, never sent to the server
  currency: {code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', flag: '🇵🇰', rate: 1},

  expenses: [],
  goals:    [],
  subscriptions: [],
  budgets:  ZERO_BUDGETS,

  streak: 0,
  points: 0,
  badges: [],

  summary: null,       // server-computed dashboard summary (or null)
};

// ─── Reducer ─────────────────────────────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {

    case 'LOAD_STATE':
      return {...state, ...action.payload};

    case 'SET_LOADING':
      return {...state, isLoading: action.val};

    // Server confirmed login/register/session-restore → hydrate everything
    case 'SET_SESSION':
      return {
        ...state,
        user:      action.user,
        isNewUser: action.user?.isNewUser ?? state.isNewUser,
        currency:  action.user?.currency ?? state.currency,
        expenses:  action.expenses ?? [],
        goals:     action.goals ?? [],
        subscriptions: action.subscriptions ?? [],
        budgets:   {...ZERO_BUDGETS, ...(action.user?.budgets || {})},
        streak:    action.user?.streak ?? 0,
        points:    action.user?.points ?? 0,
        badges:    action.user?.badges ?? [],
      };

    case 'LOGOUT':
      return {
        ...initialState,
        isLoading:  false,
        isDarkMode: state.isDarkMode, // theme survives logout
      };

    // ── UI-only actions (fine to dispatch directly from screens) ─────────────
    case 'SET_THEME':    return {...state, isDarkMode: action.val};
    case 'SET_CURRENCY': return {...state, currency: action.currency};

    // ── Data actions (dispatched by the async creators after API success) ────
    case 'SET_EXPENSES': return {...state, expenses: action.expenses};
    case 'SET_GOALS':    return {...state, goals: action.goals};
    case 'SET_SUBSCRIPTIONS': return {...state, subscriptions: action.subscriptions};
    case 'SET_PRO_STATUS':
      return {...state, user: {...state.user, isPro: action.isPro, proTier: action.proTier, proSince: action.proSince}};
    case 'SET_SUMMARY':  return {...state, summary: action.summary};

    // Points/badges are computed in the action creator (so the exact same
    // values can be persisted to the server in the same breath) and just
    // applied here, rather than recomputed independently in two places.
    case 'ADD_EXPENSE':
      return {
        ...state,
        expenses: [action.expense, ...state.expenses],
        points:   action.points,
        badges:   action.badges,
      };

    case 'UPDATE_EXPENSE':
      return {...state, expenses: state.expenses.map(e => e.id === action.expense.id ? action.expense : e)};

    case 'DELETE_EXPENSE':
      return {...state, expenses: state.expenses.filter(e => e.id !== action.id)};

    case 'ADD_GOAL':
      return {
        ...state,
        goals:  [...state.goals, action.goal],
        points: action.points,
        badges: action.badges,
      };

    case 'UPDATE_GOAL':
      return {...state, goals: state.goals.map(g => g.id === action.goal.id ? action.goal : g)};

    case 'DELETE_GOAL':
      return {...state, goals: state.goals.filter(g => g.id !== action.id)};

    case 'TRANSFER_TO_GOAL':
      return {
        ...state,
        goals:    state.goals.map(g => g.id === action.goal.id ? action.goal : g),
        expenses: [action.transferExpense, ...state.expenses],
        points:   action.points,
      };

    case 'ADD_SUBSCRIPTION':
      return {...state, subscriptions: [...state.subscriptions, action.subscription]};

    case 'UPDATE_SUBSCRIPTION':
      return {...state, subscriptions: state.subscriptions.map(s => s.id === action.subscription.id ? action.subscription : s)};

    case 'DELETE_SUBSCRIPTION':
      return {...state, subscriptions: state.subscriptions.filter(s => s.id !== action.id)};

    // Paying a subscription touches two collections at once: the subscription
    // itself (isPaid/dueDate rolled forward) and a new expense recording the
    // payment — same two-collection pattern as TRANSFER_TO_GOAL above.
    case 'PAY_SUBSCRIPTION':
      return {
        ...state,
        subscriptions: state.subscriptions.map(s => s.id === action.subscription.id ? action.subscription : s),
        expenses:      [action.expense, ...state.expenses],
        points:        action.points,
        badges:        action.badges,
      };

    case 'SET_BUDGET':
      return {...state, budgets: {...ZERO_BUDGETS, ...action.budgets}};

    case 'SET_GAMIFICATION':
      return {...state, points: action.points, badges: action.badges, streak: action.streak};

    case 'COMPLETE_ONBOARDING':
      return {...state, isNewUser: false};

    default:
      return state;
  }
}

// ─── AppProvider ─────────────────────────────────────────────────────────────
export function AppProvider({children}) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // ── Helper: pull everything for the logged-in user from the server ────────
  // Called after login/register and on app relaunch with a valid token.
  // A single api.getMe() call covers user + currency + budgets + points +
  // badges + streak, since toPublicUser() on the backend already nests all
  // of that under the user object — no separate /profile call needed.
  async function hydrateFromServer() {
    const [user, expenses, goals, subscriptions] = await Promise.all([
      api.getMe(),
      api.getExpenses(),
      api.getGoals(),
      api.getSubscriptions(),
    ]);
    dispatch({type: 'SET_SESSION', user, expenses, goals, subscriptions});

    // Summary is non-critical — fetch it but don't block the session on it
    api.getSummary()
      .then(summary => dispatch({type: 'SET_SUMMARY', summary}))
      .catch(() => {});
  }

  // ── Effect 1: On launch — restore session from stored token ───────────────
  useEffect(() => {
    (async () => {
      try {
        // Show cached data instantly while we talk to the server (offline-first feel)
        const cached = await AsyncStorage.getItem('spendwise_cache');
        if (cached) dispatch({type: 'LOAD_STATE', payload: JSON.parse(cached)});

        const token = await getToken();
        if (token) {
          // Token exists → verify it by hydrating; a 401 here means it expired
          await hydrateFromServer();
        }
      } catch (_) {
        // Expired/invalid token or no network with no cache → land on login screen
        await clearToken();
        dispatch({type: 'LOGOUT'});
      } finally {
        dispatch({type: 'SET_LOADING', val: false});
      }
    })();
  }, []);

  // ── Effect 2: Cache state locally so relaunches render instantly ──────────
  // NOTE: this is a CACHE now, not the source of truth. The server is truth.
  useEffect(() => {
    if (state.user) {
      AsyncStorage.setItem('spendwise_cache', JSON.stringify({
        user:       state.user,
        isDarkMode: state.isDarkMode,
        currency:   state.currency,
        expenses:   state.expenses,
        goals:      state.goals,
        subscriptions: state.subscriptions,
        budgets:    state.budgets,
        streak:     state.streak,
        points:     state.points,
        badges:     state.badges,
        isNewUser:  state.isNewUser,
      })).catch(() => {});
    }
  }, [state]);

  // ── Async action creators ──────────────────────────────────────────────────
  // Screens call these instead of dispatching data actions directly.
  // Pattern for every mutation: hit the API first → dispatch on success.
  // All of them THROW on failure — wrap calls in try/catch and Alert err.message.
  const actions = {

    // Register → server creates the user → save token → hydrate (empty data)
    async register(name, email, password) {
      const {token} = await api.register(name, email, password);
      await saveToken(token);
      await hydrateFromServer();
    },

    // Login → save token → pull this user's real data from the server
    async login(email, password) {
      const {token} = await api.login(email, password);
      await saveToken(token);
      await hydrateFromServer();
    },

    async logout() {
      await clearToken();
      await AsyncStorage.removeItem('spendwise_cache');
      dispatch({type: 'LOGOUT'});
    },

    // No session exists yet at this point in the flow, so these just proxy
    // straight through to the API — nothing to dispatch.
    async forgotPassword(email) {
      return api.forgotPassword(email);
    },

    async resetPassword(email, code, newPassword) {
      return api.resetPassword(email, code, newPassword);
    },

    // Backs the mock social sign-in sheet — email-only, no password check.
    // Returns the user (with a real isNewUser flag) so the caller can route
    // to Onboarding vs Main correctly, instead of guessing from which of
    // two calls happened to succeed.
    async mockSocialAuth(name, email) {
      const {token, user} = await api.mockSocialAuth(name, email);
      await saveToken(token);
      await hydrateFromServer();
      return user;
    },

    // ── Pro subscription (Stripe) ────────────────────────────────────────────
    // Thin wrappers only — ProUpgradeModal owns the actual browser-opening /
    // polling flow, since that's UI-flow logic, not session state.
    // redirectUrl is the app's deep link (Linking.createURL('payment-complete')
    // from ProUpgradeModal) — passed through so the backend can set it as the
    // Checkout Session's success_url, letting Stripe hand control back to the
    // app instead of leaving the user on a browser page after paying.
    async createCheckoutSession(tier, redirectUrl) {
      return api.createCheckoutSession(tier, redirectUrl);
    },

    async refreshProStatus() {
      const status = await api.getProStatus();
      dispatch({type: 'SET_PRO_STATUS', ...status});
      return status;
    },

    // ── Expenses ────────────────────────────────────────────────────────────
    async addExpense(expense) {
      const saved = await api.addExpense(expense);

      // Compute the gamification bump here (once) so we can both dispatch it
      // locally AND persist the exact same values to the server in one call.
      const newPoints = state.points + 10;
      const newBadges = [...state.badges];
      if (!newBadges.includes('first_expense')) newBadges.push('first_expense');
      if (state.expenses.length + 1 >= 100 && !newBadges.includes('hundred_tx')) {
        newBadges.push('hundred_tx');
      }

      dispatch({type: 'ADD_EXPENSE', expense: saved, points: newPoints, badges: newBadges});
      api.updateProfile({points: newPoints, badges: newBadges}).catch(() => {});
      actions.refreshSummary();
    },

    async updateExpense(expense) {
      const saved = await api.updateExpense(expense);
      dispatch({type: 'UPDATE_EXPENSE', expense: saved});
      actions.refreshSummary();
    },

    async deleteExpense(id) {
      await api.deleteExpense(id);
      dispatch({type: 'DELETE_EXPENSE', id});
      actions.refreshSummary();
    },

    // ── Goals ───────────────────────────────────────────────────────────────
    async addGoal(goal) {
      const saved = await api.addGoal(goal);

      const newPoints = state.points + 50;
      const newBadges = [...state.badges];
      if (!newBadges.includes('goal_setter')) newBadges.push('goal_setter');

      dispatch({type: 'ADD_GOAL', goal: saved, points: newPoints, badges: newBadges});
      api.updateProfile({points: newPoints, badges: newBadges}).catch(() => {});
    },

    async updateGoal(goal) {
      const saved = await api.updateGoal(goal);
      dispatch({type: 'UPDATE_GOAL', goal: saved});
    },

    async deleteGoal(id) {
      await api.deleteGoal(id);
      dispatch({type: 'DELETE_GOAL', id});
    },

    // Transfer = add to the goal's saved amount on the server (via the
    // dedicated /contribute route) + record a matching expense for history.
    async transferToGoal(goalId, goalName, amount) {
      const savedGoal = await api.contributeToGoal(goalId, amount);

      const transferExpense = await api.addExpense({
        desc:     `Transfer → ${goalName}`,
        amount,
        cat:      'Savings',
        emoji:    '🎯',
        date:     new Date().toISOString(),
        isIncome: false,
      });

      const newPoints = state.points + 25;
      dispatch({type: 'TRANSFER_TO_GOAL', goal: savedGoal, transferExpense, points: newPoints});
      api.updateProfile({points: newPoints}).catch(() => {});
      actions.refreshSummary();
    },

    // ── Subscriptions ───────────────────────────────────────────────────────
    async addSubscription(subscription) {
      const saved = await api.addSubscription(subscription);
      dispatch({type: 'ADD_SUBSCRIPTION', subscription: saved});
      return saved;
    },

    async updateSubscription(subscription) {
      const saved = await api.updateSubscription(subscription);
      dispatch({type: 'UPDATE_SUBSCRIPTION', subscription: saved});
      return saved;
    },

    async deleteSubscription(id) {
      await api.deleteSubscription(id);
      dispatch({type: 'DELETE_SUBSCRIPTION', id});
    },

    // Marking a subscription paid = record the payment as an expense (for
    // history) AND roll the subscription's due date forward — two API calls,
    // one combined dispatch. Mirrors transferToGoal's shape above.
    async markSubscriptionPaid(subscription) {
      const savedSub = await api.markSubscriptionPaid(subscription.id);

      const expense = await api.addExpense({
        desc:     `${subscription.name} Subscription`,
        amount:   subscription.price,
        cat:      'Bills',
        emoji:    '📱',
        date:     new Date().toISOString(),
        isIncome: false,
      });

      const newPoints = state.points + 10;
      const newBadges = [...state.badges];
      if (!newBadges.includes('first_expense')) newBadges.push('first_expense');

      dispatch({type: 'PAY_SUBSCRIPTION', subscription: savedSub, expense, points: newPoints, badges: newBadges});
      api.updateProfile({points: newPoints, badges: newBadges}).catch(() => {});
      actions.refreshSummary();
      return savedSub;
    },

    // ── Profile / currency / budgets ─────────────────────────────────────────
    async updateProfile(partial) {
      const user = await api.updateProfile(partial);
      dispatch({type: 'SET_SESSION', user, expenses: state.expenses, goals: state.goals, subscriptions: state.subscriptions});
      return user;
    },

    async setCurrency(currency) {
      const saved = await api.updateCurrency(currency);
      dispatch({type: 'SET_CURRENCY', currency: saved});
    },

    async setBudgets(budgets) {
      const merged = {...ZERO_BUDGETS, ...budgets};
      const saved = await api.updateBudgets(merged);
      dispatch({type: 'SET_BUDGET', budgets: saved});
      actions.refreshSummary();
    },

    async completeOnboarding() {
      dispatch({type: 'COMPLETE_ONBOARDING'});
      api.updateProfile({isNewUser: false}).catch(() => {});
    },

    // Refresh server-side dashboard math (spent, remaining, per-category)
    refreshSummary() {
      api.getSummary()
        .then(summary => dispatch({type: 'SET_SUMMARY', summary}))
        .catch(() => {});
    },

    // Pull-to-refresh handler: re-sync everything from the server
    async refreshAll() {
      await hydrateFromServer();
    },
  };

  return (
    <AppContext.Provider value={{state, dispatch, actions}}>
      {children}
    </AppContext.Provider>
  );
}

// ─── useApp hook ─────────────────────────────────────────────────────────────
//   const { state, dispatch, actions } = useApp();
//   • state    → read data (unchanged for screens)
//   • dispatch → UI-only actions (SET_THEME, SET_CURRENCY)
//   • actions  → everything that touches data (await actions.addExpense(...))
export const useApp = () => useContext(AppContext);