export type ViewportSize = { width: number; height: number; fullHeight: number };

const KEYBOARD_RATIO = 0.75;

export function trackViewport(prev: ViewportSize | null, width: number, height: number): ViewportSize {
  const fullHeight = prev && prev.width === width ? Math.max(prev.fullHeight, height) : height;
  return { width, height, fullHeight };
}

export function isKeyboardOpen(size: ViewportSize | null): boolean {
  return size !== null && size.height < size.fullHeight * KEYBOARD_RATIO;
}
