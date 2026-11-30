/**
 * Forces permanent macOS desktop mode across all screen sizes.
 * On viewports narrower than MIN_DESKTOP_WIDTH (1024px), scales #root cleanly
 * to behave like a smaller Mac display and translates pointer/DOM coordinates
 * transparently so dragging, resizing, Dock magnification, and menus align 1:1.
 */

export interface DesktopViewportState {
  scale: number;
  width: number;
  height: number;
  realWidth: number;
  realHeight: number;
  isMobileScaled: boolean;
}

const MIN_DESKTOP_WIDTH = 1024;

declare global {
  interface Window {
    __MACOS_VP__?: DesktopViewportState;
  }
}

let installedVirtualizers = false;

function computeViewport(prev?: DesktopViewportState): DesktopViewportState {
  const docEl = document.documentElement;
  const realWidth = Math.max(1, Math.round(docEl.clientWidth || window.innerWidth || 1024));
  const rawHeight = Math.max(1, Math.round(docEl.clientHeight || window.innerHeight || 768));

  // Prevent Android/mobile soft keyboard shrink from squishing the entire desktop layout
  const activeEl = document.activeElement;
  const isEditingInput =
    !!activeEl &&
    activeEl instanceof Element &&
    activeEl.matches('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
  const realHeight =
    prev && isEditingInput && Math.abs(prev.realWidth - realWidth) < 2 && rawHeight < prev.realHeight
      ? prev.realHeight
      : rawHeight;

  if (realWidth >= MIN_DESKTOP_WIDTH) {
    return {
      scale: 1,
      width: realWidth,
      height: realHeight,
      realWidth,
      realHeight,
      isMobileScaled: false,
    };
  }

  const scale = realWidth / MIN_DESKTOP_WIDTH;
  const virtualWidth = MIN_DESKTOP_WIDTH;
  const virtualHeight = Math.max(640, Math.round(realHeight / scale));

  return {
    scale,
    width: virtualWidth,
    height: virtualHeight,
    realWidth,
    realHeight,
    isMobileScaled: true,
  };
}

function applyRootLayout(vp: DesktopViewportState): void {
  const root = document.getElementById('root');
  if (!root) return;

  if (vp.isMobileScaled) {
    root.style.width = `${vp.width}px`;
    root.style.height = `${vp.height}px`;
    root.style.transform = `scale(${vp.scale})`;
    root.style.transformOrigin = '0 0';
    root.dataset.desktopMode = 'scaled';
  } else {
    root.style.width = '100%';
    root.style.height = '100%';
    root.style.transform = '';
    root.style.transformOrigin = '';
    root.dataset.desktopMode = 'native';
  }
}

function installCoordinateVirtualizers(): void {
  if (installedVirtualizers) return;
  installedVirtualizers = true;

  const nativeInnerWidthDesc = Object.getOwnPropertyDescriptor(window, 'innerWidth');
  const nativeInnerHeightDesc = Object.getOwnPropertyDescriptor(window, 'innerHeight');

  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    get() {
      const vp = window.__MACOS_VP__;
      if (vp) return vp.width;
      return nativeInnerWidthDesc?.get
        ? nativeInnerWidthDesc.get.call(window)
        : document.documentElement.clientWidth;
    },
  });

  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    get() {
      const vp = window.__MACOS_VP__;
      if (vp) return vp.height;
      return nativeInnerHeightDesc?.get
        ? nativeInnerHeightDesc.get.call(window)
        : document.documentElement.clientHeight;
    },
  });

  const clientXDesc = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'clientX');
  const clientYDesc = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'clientY');

  if (clientXDesc?.get) {
    Object.defineProperty(MouseEvent.prototype, 'clientX', {
      configurable: true,
      get() {
        const raw = clientXDesc.get!.call(this);
        const vp = window.__MACOS_VP__;
        if (!vp || vp.scale === 1) return raw;
        return raw / vp.scale;
      },
    });
  }

  if (clientYDesc?.get) {
    Object.defineProperty(MouseEvent.prototype, 'clientY', {
      configurable: true,
      get() {
        const raw = clientYDesc.get!.call(this);
        const vp = window.__MACOS_VP__;
        if (!vp || vp.scale === 1) return raw;
        return raw / vp.scale;
      },
    });
  }

  const nativeGetBCR = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function patchedGetBoundingClientRect(
    this: Element
  ): DOMRect {
    const rect = nativeGetBCR.call(this);
    const vp = window.__MACOS_VP__;
    if (!vp || vp.scale === 1) return rect;

    const root = document.getElementById('root');
    if (!root || !root.contains(this)) return rect;

    const s = vp.scale;
    return new DOMRect(
      rect.x / s,
      rect.y / s,
      rect.width / s,
      rect.height / s
    );
  };
}

export function initDesktopViewport(): () => void {
  installCoordinateVirtualizers();

  const update = () => {
    const prev = window.__MACOS_VP__;
    const vp = computeViewport(prev);
    window.__MACOS_VP__ = vp;
    applyRootLayout(vp);

    if (
      prev &&
      (prev.width !== vp.width ||
        prev.height !== vp.height ||
        prev.scale !== vp.scale)
    ) {
      window.dispatchEvent(new Event('macos-viewport-change'));
    }
  };

  update();

  let rafId = 0;
  const scheduleUpdate = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(update);
  };

  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('orientationchange', scheduleUpdate, { passive: true });

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', scheduleUpdate);
    window.removeEventListener('orientationchange', scheduleUpdate);
  };
}
