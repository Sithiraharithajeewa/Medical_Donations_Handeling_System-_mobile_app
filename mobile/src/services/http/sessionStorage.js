import {
  getStoredItem,
  removeStoredItem,
  setStoredItem,
} from '../../utils/appStorage';

const SESSION_KEY = '@healio/mobile-session';

export async function saveSessionSnapshot(snapshot) {
  await setStoredItem(SESSION_KEY, JSON.stringify(snapshot));
}

export async function loadSessionSnapshot() {
  const raw = await getStoredItem(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    await removeStoredItem(SESSION_KEY);
    return null;
  }
}

export async function clearSessionSnapshot() {
  await removeStoredItem(SESSION_KEY);
}
