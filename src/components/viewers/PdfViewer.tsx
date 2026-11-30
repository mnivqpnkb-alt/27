import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { VfsNode } from '../../fs/indexedDbFs';
import { formatBytes, getFileBlob } from '../../fs/indexedDbFs';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerProps {
  file: VfsNode;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ file }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1.1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stubText, setStubText] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<number[]>([]);
  const [hitIndex, setHitIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Load PDF document from IndexedDB Blob, assetUrl, or text stub fallback
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStubText(null);
    setNumPages(0);
    setPageNum(1);
    setPageInput('1');
    setSearchHits([]);

    const load = async () => {
      try {
        let bytes: Uint8Array | null = null;
        const blob = await getFileBlob(file.id);
        if (blob) {
          bytes = new Uint8Array(await blob.arrayBuffer());
        } else if (file.assetUrl) {
          const res = await fetch(file.assetUrl);
          if (res.ok) {
            bytes = new Uint8Array(await res.arrayBuffer());
          }
        } else if (file.content?.startsWith('data:application/pdf')) {
          const base64 = file.content.split(',')[1] ?? '';
          const bin = atob(base64);
          bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        }

        if (!bytes) {
          if (!cancelled) {
            if (file.content) {
              setStubText(file.content);
            } else {
              setError('PDF binary payload is unavailable.');
            }
            setLoading(false);
          }
          return;
        }

        // Verify PDF signature (%PDF-)
        const header = new TextDecoder().decode(bytes.slice(0, 8));
        if (!header.includes('%PDF-')) {
          if (!cancelled) {
            setStubText(file.content ?? new TextDecoder().decode(bytes));
            setLoading(false);
          }
          return;
        }

        const task = pdfjsLib.getDocument({ data: bytes });
        loadingTaskRef.current = task;
        const doc = await task.promise;
        if (cancelled) {
          await doc.cleanup();
          await task.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to parse PDF.');
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
    };
  }, [file.id, file.assetUrl, file.content]);

  // Render active page onto canvas preserving aspect ratio
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || pageNum < 1 || pageNum > numPages) return;

    let cancelled = false;
    const renderPage = async () => {
      try {
        renderTaskRef.current?.cancel();
        const page = await doc.getPage(pageNum);
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: zoom });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    };

    void renderPage();
    setPageInput(String(pageNum));

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [numPages, pageNum, zoom]);

  // Text search across all pages
  useEffect(() => {
    const doc = pdfDocRef.current;
    const q = searchQuery.trim().toLowerCase();
    if (!doc || !q) {
      setSearchHits([]);
      setHitIndex(0);
      return;
    }

    let cancelled = false;
    const runSearch = async () => {
      const hits: number[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        if (cancelled) return;
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .toLowerCase();
        if (text.includes(q)) {
          hits.push(i);
        }
      }
      if (!cancelled) {
        setSearchHits(hits);
        setHitIndex(0);
        if (hits.length > 0) {
          setPageNum(hits[0]);
        }
      }
    };

    const timer = window.setTimeout(() => void runSearch(), 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, numPages]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // ignore if fullscreen denied
    }
  };

  const jumpPage = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= numPages) {
      setPageNum(parsed);
    } else {
      setPageInput(String(pageNum));
    }
  };

  const nextMatch = () => {
    if (searchHits.length === 0) return;
    const next = (hitIndex + 1) % searchHits.length;
    setHitIndex(next);
    setPageNum(searchHits[next]);
  };

  if (stubText !== null) {
    return (
      <div ref={containerRef} className="vfs-viewer-shell">
        <div className="vfs-viewer-toolbar">
          <span className="text-[12px] font-medium truncate">{file.name} (Simulated PDF)</span>
          <button type="button" className="vfs-viewer-btn" onClick={toggleFullscreen}>
            {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 flex justify-center bg-black/5 dark:bg-black/25">
          <div className="w-full max-w-[600px] min-h-[700px] rounded-[8px] bg-white text-black p-10 shadow-lg select-text">
            <pre className="whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed select-text">
              {stubText}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="vfs-viewer-shell">
      <div className="vfs-viewer-toolbar">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="vfs-viewer-btn"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <input
            type="text"
            aria-label="Page number"
            className="vfs-viewer-input w-[42px] text-center tabular-nums"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onBlur={() => jumpPage(pageInput)}
            onKeyDown={(e) => e.key === 'Enter' && jumpPage(pageInput)}
          />
          <span className="text-[11.5px] text-label-2 tabular-nums">
            / {numPages || '—'}
          </span>
          <button
            type="button"
            className="vfs-viewer-btn"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
          >
            Next
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="vfs-viewer-btn"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
          >
            −
          </button>
          <span className="text-[11.5px] text-label-2 tabular-nums w-[44px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="vfs-viewer-btn"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
          >
            +
          </button>
          <button
            type="button"
            className="vfs-viewer-btn"
            onClick={() => setZoom(1.1)}
          >
            Reset
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="search"
            placeholder="Search PDF…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && nextMatch()}
            className="vfs-viewer-input w-[130px]"
          />
          {searchQuery.trim() !== '' && (
            <button
              type="button"
              className="vfs-viewer-btn"
              disabled={searchHits.length === 0}
              onClick={nextMatch}
            >
              {searchHits.length > 0
                ? `${hitIndex + 1}/${searchHits.length} pg`
                : '0 hits'}
            </button>
          )}
          <button type="button" className="vfs-viewer-btn" onClick={toggleFullscreen}>
            {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-5 flex justify-center items-start bg-black/10 dark:bg-black/35">
        {loading ? (
          <div className="text-[12.5px] text-label-2 py-12">Rendering PDF…</div>
        ) : error ? (
          <div className="surface-content border border-separator rounded-[12px] p-6 max-w-[420px] text-center mt-8">
            <div className="text-[14px] font-semibold text-label">{file.name}</div>
            <div className="text-[12px] text-label-2 mt-1">
              {file.size ? `${formatBytes(file.size)} · ` : ''}PDF Error: {error}
            </div>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="shadow-xl rounded-[4px] bg-white max-w-none"
          />
        )}
      </div>
    </div>
  );
};
