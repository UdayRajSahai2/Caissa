/** The high-contrast board (spec 14.3): one setting for every board, saved on this device. */
export const BOARD_STORAGE_KEY = "caissa-board";
const CONTRAST = "contrast";
const listeners = new Set<() => void>();

export function boardContrast(): boolean {
  return document.documentElement.getAttribute("data-board") === CONTRAST;
}

export function setBoardContrast(on: boolean): void {
  if (on) {
    document.documentElement.setAttribute("data-board", CONTRAST);
  } else {
    document.documentElement.removeAttribute("data-board");
  }
  try {
    window.localStorage.setItem(BOARD_STORAGE_KEY, on ? CONTRAST : "standard");
  } catch {
    // Storage can be blocked; the choice still holds for this visit.
  }
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeBoardContrast(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
