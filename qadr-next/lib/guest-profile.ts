import { GUEST_NAME_STORAGE_KEY } from './constants';
import {
  safeLocalStorageGet,
  safeLocalStorageSet,
} from './utils';

export function saveGuestProfileName(rawName: string): string | null {
  const name = rawName.trim();
  if (!name || !safeLocalStorageSet(GUEST_NAME_STORAGE_KEY, name)) {
    return null;
  }
  return safeLocalStorageGet(GUEST_NAME_STORAGE_KEY) === name ? name : null;
}

export function loadGuestProfileName(): string {
  return (safeLocalStorageGet(GUEST_NAME_STORAGE_KEY) || '').trim();
}
