let activeScope = "guest";
const scopeListeners = new Set<() => void>();

export function getStorageAccountScope(): string {
  return activeScope;
}

export function setStorageAccountScope(userId: string | null | undefined): void {
  const nextScope = userId ? `user:${userId}` : "guest";
  if (nextScope === activeScope) {
    return;
  }
  activeScope = nextScope;
  for (const listener of scopeListeners) {
    listener();
  }
}

export function subscribeAccountScopeChange(listener: () => void): () => void {
  scopeListeners.add(listener);
  return () => {
    scopeListeners.delete(listener);
  };
}
