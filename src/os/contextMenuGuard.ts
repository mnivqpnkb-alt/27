/**
 * Suppresses native Chrome right-click / long-press context menus across the
 * macOS simulator UI while preserving native editing menus inside inputs,
 * textareas, contenteditable regions, and explicitly selectable text viewers.
 * Also converts mobile touch long-presses into synthetic `contextmenu` events
 * so custom macOS context menus work smoothly on touch devices.
 */

const EDITABLE_OR_SELECTABLE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [contenteditable=""], .select-text, [data-allow-native-context]';

const LONG_PRESS_DURATION_MS = 460;
const LONG_PRESS_MOVE_TOLERANCE_PX = 12;

declare global {
  interface Window {
    __MACOS_CTX_LAST_TS__?: number;
  }
}

function isNativeMenuAllowed(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return !!target.closest(EDITABLE_OR_SELECTABLE_SELECTOR);
}

export function initContextMenuGuard(): () => void {
  const syntheticEvents = new WeakSet<Event>();
  let lastSyntheticAt = 0;
  let suppressTapUntil = 0;

  // Capture phase: suppress duplicate native Chrome contextmenu firing right after synthetic touch long-press
  const handleContextMenuCapture = (event: MouseEvent) => {
    if (syntheticEvents.has(event)) return;
    if (isNativeMenuAllowed(event.target)) return;
    if (Date.now() - lastSyntheticAt < 1000) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  // Bubble phase: React's onContextMenu runs first on mouse right-click or synthetic touch long-press,
  // while native browser menu is always suppressed outside editable/selectable regions.
  const handleContextMenuBubble = (event: MouseEvent) => {
    if (isNativeMenuAllowed(event.target)) {
      return;
    }
    event.preventDefault();
  };

  // Suppress synthesized click/dblclick immediately after a touch long-press
  const handlePostLongPressClick = (event: MouseEvent) => {
    if (Date.now() < suppressTapUntil && !isNativeMenuAllowed(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleDragStart = (event: DragEvent) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && !isNativeMenuAllowed(target)) {
      event.preventDefault();
    }
  };

  // Touch long-press -> synthetic contextmenu for custom macOS menus
  let pressTimer: number | null = null;
  let startX = 0;
  let startY = 0;
  let activePointerId: number | null = null;
  let pressedTarget: Element | null = null;

  const clearPress = () => {
    if (pressTimer !== null) {
      window.clearTimeout(pressTimer);
      pressTimer = null;
    }
    activePointerId = null;
    pressedTarget = null;
  };

  const dismissActiveKeyboardIfOutside = (event: PointerEvent) => {
    const active = document.activeElement;
    if (
      !active ||
      !(active instanceof HTMLElement) ||
      !active.matches('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
    ) {
      return;
    }
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], button, a, label, [role="menuitem"], .glass-menu')
    ) {
      return;
    }
    active.blur();
  };

  const handleTouchMovePinchGuard = (event: TouchEvent) => {
    if (event.touches.length > 1) {
      event.preventDefault();
    }
  };

  const handleGestureStart = (event: Event) => {
    event.preventDefault();
  };

  const handlePointerDown = (event: PointerEvent) => {
    dismissActiveKeyboardIfOutside(event);
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (isNativeMenuAllowed(event.target)) return;
    if (!(event.target instanceof Element)) return;

    const root = document.getElementById('root');
    if (!root || !root.contains(event.target)) return;

    clearPress();
    activePointerId = event.pointerId;
    pressedTarget = event.target;

    // Recover native coordinates for MouseEvent constructor (desktopViewport getter divides by scale)
    const scale = window.__MACOS_VP__?.scale ?? 1;
    const nativeClientX = event.clientX * scale;
    const nativeClientY = event.clientY * scale;
    startX = nativeClientX;
    startY = nativeClientY;

    pressTimer = window.setTimeout(() => {
      const target = pressedTarget;
      clearPress();
      if (!target || !document.contains(target) || isNativeMenuAllowed(target)) return;

      const now = Date.now();
      lastSyntheticAt = now;
      suppressTapUntil = now + 700;
      window.__MACOS_CTX_LAST_TS__ = now;

      const syntheticEvent = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        view: window,
        button: 2,
        buttons: 2,
        clientX: nativeClientX,
        clientY: nativeClientY,
      });
      syntheticEvents.add(syntheticEvent);
      target.dispatchEvent(syntheticEvent);
    }, LONG_PRESS_DURATION_MS);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    const scale = window.__MACOS_VP__?.scale ?? 1;
    const dx = event.clientX * scale - startX;
    const dy = event.clientY * scale - startY;
    if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_TOLERANCE_PX) {
      clearPress();
    }
  };

  const handlePointerEnd = (event: PointerEvent) => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    clearPress();
  };

  document.addEventListener('contextmenu', handleContextMenuCapture, true);
  document.addEventListener('contextmenu', handleContextMenuBubble, false);
  window.addEventListener('click', handlePostLongPressClick, true);
  window.addEventListener('dblclick', handlePostLongPressClick, true);
  document.addEventListener('dragstart', handleDragStart, true);
  document.addEventListener('touchmove', handleTouchMovePinchGuard, { passive: false });
  document.addEventListener('gesturestart', handleGestureStart, { passive: false });
  window.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });
  window.addEventListener('pointermove', handlePointerMove, { capture: true, passive: true });
  window.addEventListener('pointerup', handlePointerEnd, { capture: true, passive: true });
  window.addEventListener('pointercancel', handlePointerEnd, { capture: true, passive: true });
  window.addEventListener('scroll', clearPress, { capture: true, passive: true });

  return () => {
    clearPress();
    document.removeEventListener('contextmenu', handleContextMenuCapture, true);
    document.removeEventListener('contextmenu', handleContextMenuBubble, false);
    window.removeEventListener('click', handlePostLongPressClick, true);
    window.removeEventListener('dblclick', handlePostLongPressClick, true);
    document.removeEventListener('dragstart', handleDragStart, true);
    document.removeEventListener('touchmove', handleTouchMovePinchGuard);
    document.removeEventListener('gesturestart', handleGestureStart);
    window.removeEventListener('pointerdown', handlePointerDown, true);
    window.removeEventListener('pointermove', handlePointerMove, true);
    window.removeEventListener('pointerup', handlePointerEnd, true);
    window.removeEventListener('pointercancel', handlePointerEnd, true);
    window.removeEventListener('scroll', clearPress, true);
  };
}
