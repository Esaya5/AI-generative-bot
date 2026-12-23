import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/**
 * State that is kept in the browser's local storage.
 * The stored value is read after mount so server and first client render match.
 */
export function useLocalStorage<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      // Unreadable or blocked storage: keep the initial value.
    }
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the app keeps working for this session.
    }
  }, [key, value, ready]);

  return [value, setValue, ready];
}
