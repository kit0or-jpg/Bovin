import { AppState } from '../types';
import { MOCK_COWS, MOCK_EXPENSES, DEFAULT_USERS } from '../constants';

const DB_NAME = 'BovineTrackDB';
const STORE_NAME = 'appState';
const KEY = 'fullState';

// Helper to open DB
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    // Check if indexedDB is available
    if (!window.indexedDB) {
      reject(new Error("IndexedDB not supported"));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const loadState = async (): Promise<Omit<AppState, 'currentUser'>> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(KEY);
      
      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          resolve(result);
        } else {
          // Default/Mock data if empty
          resolve({
            cows: MOCK_COWS,
            expenses: MOCK_EXPENSES,
            users: DEFAULT_USERS
          });
        }
      };
      
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("IndexedDB load error, falling back to mocks", err);
    // Fallback if IndexedDB fails (e.g. incognito mode in some browsers)
    return {
      cows: MOCK_COWS,
      expenses: MOCK_EXPENSES,
      users: DEFAULT_USERS
    };
  }
};

export const saveState = async (state: Omit<AppState, 'currentUser'>) => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.put(state, KEY);
  } catch (err) {
    console.error("IndexedDB save error", err);
  }
};