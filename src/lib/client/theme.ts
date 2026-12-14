export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "ngebisnisyuk-theme";
const REVEAL_DURATION_MS = 420;

export const THEME_INIT_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){t="dark"}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t})()`;

const listeners = new Set<() => void>();
let observerAttached = false;
let internalWrite = false;
let desiredTheme: Theme | null = null;

function isValidTheme(value: string | null | undefined): value is Theme {
  return value === "light" || value === "dark";
}

function readStoredTheme(): Theme | null {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(raw) ? raw : null;
  } catch {
    return null;
  }
}

function syncRootAttributes(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  internalWrite = true;
  try {
    if (root.dataset.theme !== theme) {
      root.dataset.theme = theme;
    }
    if (root.style.colorScheme !== theme) {
      root.style.colorScheme = theme;
    }
  } finally {
    internalWrite = false;
  }
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function attachThemeObservers() {
  if (observerAttached || typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  observerAttached = true;

  window.addEventListener("storage", (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const next: Theme = isValidTheme(event.newValue) ? event.newValue : "dark";
    desiredTheme = next;
    syncRootAttributes(next);
    notifyListeners();
  });

  if (typeof MutationObserver === "function") {
    const observer = new MutationObserver(() => {
      if (internalWrite) return;
      const expected = desiredTheme ?? readStoredTheme();
      const attr = document.documentElement.dataset.theme;
      if (expected && attr !== expected) {
        // Restore theme if framework reconciliation resets attributes on <html>.
        syncRootAttributes(expected);
        return;
      }
      notifyListeners();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
}

export function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (isValidTheme(attr)) return attr;
  const stored = desiredTheme ?? readStoredTheme() ?? "dark";
  syncRootAttributes(stored);
  return stored;
}

export function serverTheme(): Theme {
  return "dark";
}

export function subscribeTheme(listener: () => void): () => void {
  attachThemeObservers();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commitTheme(theme: Theme) {
  desiredTheme = theme;
  try {
    if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    syncRootAttributes(theme);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => root.classList.remove("theme-switching")),
      );
    } else {
      root.classList.remove("theme-switching");
    }
  }

  notifyListeners();
}

export function applyTheme(theme: Theme, origin?: { x: number; y: number }) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    commitTheme(theme);
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!origin || reduceMotion || typeof document.startViewTransition !== "function") {
    commitTheme(theme);
    return;
  }

  const root = document.documentElement;
  let committed = false;
  const runCommit = () => {
    if (!committed) {
      committed = true;
      commitTheme(theme);
    }
  };

  root.classList.add("theme-transitioning");

  try {
    const transition = document.startViewTransition(runCommit);
    transition.ready
      .then(() => {
        const radius = Math.hypot(
          Math.max(origin.x, window.innerWidth - origin.x),
          Math.max(origin.y, window.innerHeight - origin.y),
        );
        root.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: REVEAL_DURATION_MS,
            easing: "cubic-bezier(0.2, 0, 0, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        runCommit();
      });

    transition.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove("theme-transitioning");
      });
  } catch {
    root.classList.remove("theme-transitioning");
    runCommit();
  }
}
