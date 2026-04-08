import AsyncStorage from '@react-native-async-storage/async-storage';

const memoryStore = new Map();

let warnedAboutFallback = false;

function isStorageUnavailable(error) {
  const message = String(error?.message || '');
  return /native module is null|cannot access legacy storage|cannot access storage|cannot create db/i.test(
    message,
  );
}

function warnOnce() {
  if (warnedAboutFallback) {
    return;
  }

  warnedAboutFallback = true;
  console.warn(
    'AsyncStorage native module is unavailable. Falling back to in-memory storage for this app session.',
  );
}

export async function getStoredItem(key) {
  try {
    const value = await AsyncStorage.getItem(key);

    if (value != null) {
      memoryStore.set(key, value);
      return value;
    }

    return memoryStore.get(key) ?? null;
  } catch (error) {
    if (isStorageUnavailable(error)) {
      warnOnce();
      return memoryStore.get(key) ?? null;
    }

    throw error;
  }
}

export async function setStoredItem(key, value) {
  memoryStore.set(key, value);

  try {
    await AsyncStorage.setItem(key, value);
  } catch (error) {
    if (isStorageUnavailable(error)) {
      warnOnce();
      return;
    }

    throw error;
  }
}

export async function removeStoredItem(key) {
  memoryStore.delete(key);

  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    if (isStorageUnavailable(error)) {
      warnOnce();
      return;
    }

    throw error;
  }
}
