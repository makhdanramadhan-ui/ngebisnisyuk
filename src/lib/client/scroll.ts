const PENDING_SECTION_KEY = "ngebisnisyuk:pending-section";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Scroll ke section dengan `id` tertentu tanpa menambahkan `#hash` ke URL.
 * Mengembalikan `false` bila elemen belum ada di DOM.
 */
export function scrollToSection(id: string): boolean {
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
  return true;
}

/** Simpan section tujuan sebelum pindah halaman (mis. dari /laporan ke /dashboard). */
export function setPendingSection(id: string): void {
  try {
    window.sessionStorage.setItem(PENDING_SECTION_KEY, id);
  } catch {
    // sessionStorage bisa tidak tersedia (mode privat); abaikan saja.
  }
}

/**
 * Jalankan saat halaman dimuat: ambil section tujuan dari sessionStorage atau `#hash` lama,
 * hapus hash dari URL, lalu scroll setelah elemen tersedia (konten bisa dirender belakangan).
 * Mengembalikan fungsi cleanup untuk membatalkan polling.
 */
export function consumePendingSection(timeoutMs = 3000): () => void {
  let id: string | null = null;
  try {
    id = window.sessionStorage.getItem(PENDING_SECTION_KEY);
    window.sessionStorage.removeItem(PENDING_SECTION_KEY);
  } catch {
    id = null;
  }

  const { hash, pathname, search } = window.location;
  if (hash.length > 1) {
    id ??= decodeURIComponent(hash.slice(1));
    window.history.replaceState(window.history.state, "", pathname + search);
  }

  if (!id) return () => {};

  const sectionId = id;
  const startedAt = performance.now();
  let frame = 0;

  const tick = () => {
    if (scrollToSection(sectionId)) return;
    if (performance.now() - startedAt < timeoutMs) {
      frame = window.requestAnimationFrame(tick);
    }
  };
  frame = window.requestAnimationFrame(tick);

  return () => window.cancelAnimationFrame(frame);
}
