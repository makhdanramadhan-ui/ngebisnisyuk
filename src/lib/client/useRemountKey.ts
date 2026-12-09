import { useEffect, useState } from "react";

export function useRemountKey(): number {
  const [remountKey, setRemountKey] = useState(0);

  useEffect(() => () => setRemountKey((key) => key + 1), []);

  return remountKey;
}
