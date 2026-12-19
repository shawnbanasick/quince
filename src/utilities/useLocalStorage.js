import { useCallback, useEffect, useRef, useState } from "react";

// The key should remain stable for the lifetime of the mounted consumer.
// The optional validator allows SortGrid to reject an invalid saved shape.
function useLocalStorage(key, initialValue, validate = () => true) {
  const resolve = () =>
    typeof initialValue === "function" ? initialValue() : initialValue;

  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        const parsed = JSON.parse(item);
        if (validate(parsed)) return parsed;
      }
    } catch (error) {
      console.error(`Error reading localStorage: ${key}`, error);
    }
    return resolve();
  });

  const latestValue = useRef(storedValue);

  // Persist initialization after commit, not during rendering.
  useEffect(() => {
    try {
      const serialized = JSON.stringify(latestValue.current);
      if (serialized !== window.localStorage.getItem(key)) {
        window.localStorage.setItem(key, serialized);
      }
    } catch (error) {
      console.error(`Error initializing localStorage: ${key}`, error);
    }
  }, [key]);

  const setValue = useCallback(
    (value) => {
      const next =
        typeof value === "function" ? value(latestValue.current) : value;
      latestValue.current = next;
      setStoredValue(() => next);
      // Preserve the old hook's synchronous persistence contract, while
      // resolving consecutive functional updates against the latest value.
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch (error) {
        console.error(`Error writing localStorage: ${key}`, error);
      }
    },
    [key],
  );

  return [storedValue, setValue];
}

export default useLocalStorage;
