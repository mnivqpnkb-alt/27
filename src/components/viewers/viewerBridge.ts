import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { VfsNode } from '../../fs/indexedDbFs';
import { PdfViewer } from './PdfViewer';
import { HtmlSandboxViewer } from './HtmlSandboxViewer';
import { UnsupportedFileViewer } from './UnsupportedFileViewer';

export interface FileViewersBridge {
  mountPdf: (el: HTMLElement, file: VfsNode) => () => void;
  mountHtml: (el: HTMLElement, file: VfsNode, virtualPath?: string) => () => void;
  mountUnsupported: (el: HTMLElement, file: VfsNode) => () => void;
}

declare global {
  interface Window {
    __MACOS_FILE_VIEWERS__?: FileViewersBridge;
  }
}

function mountReactNode(el: HTMLElement, node: React.ReactElement): () => void {
  const root: Root = createRoot(el);
  root.render(node);
  return () => {
    window.queueMicrotask(() => root.unmount());
  };
}

export function installFileViewersBridge(): FileViewersBridge {
  const bridge: FileViewersBridge = {
    mountPdf: (el, file) => mountReactNode(el, React.createElement(PdfViewer, { file })),
    mountHtml: (el, file, virtualPath) =>
      mountReactNode(el, React.createElement(HtmlSandboxViewer, { file, virtualPath })),
    mountUnsupported: (el, file) =>
      mountReactNode(el, React.createElement(UnsupportedFileViewer, { file })),
  };
  window.__MACOS_FILE_VIEWERS__ = bridge;
  return bridge;
}
