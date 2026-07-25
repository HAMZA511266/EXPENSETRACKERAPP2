import * as SecureStore from 'expo-secure-store';

// PIN lock is intentionally a DEVICE-level preference, not a backend/User
// field — biometric/PIN enrollment on one phone has no meaning on another,
// so there's nothing to sync. expo-secure-store already encrypts its
// contents at the OS level (Keychain on iOS, Keystore-backed on Android),
// which is why the PIN itself is stored as-is rather than re-hashed here —
// for a 4-digit PIN protecting local export actions, that's the right
// amount of security for the actual threat model (casual snooping on a
// found/borrowed phone), not something that needs its own crypto on top.
const PIN_KEY = 'spendwise_pin_lock';

// Whether a PIN is currently set — this IS the "is PIN lock enabled" state;
// there's no separate on/off flag to keep in sync with it.
export async function isPinLockEnabled() {
  const pin = await SecureStore.getItemAsync(PIN_KEY);
  return !!pin;
}

export async function setPinLock(pin) {
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

export async function verifyPinLock(pin) {
  const stored = await SecureStore.getItemAsync(PIN_KEY);
  return stored !== null && stored === pin;
}

export async function disablePinLock() {
  await SecureStore.deleteItemAsync(PIN_KEY);
}
