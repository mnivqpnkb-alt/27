import React, { useEffect, useMemo, useState } from 'react';
import type { VfsNode } from '../../fs/indexedDbFs';
import { getFileBlob } from '../../fs/indexedDbFs';

interface HtmlSandboxViewerProps {
  file: VfsNode;
  virtualPath?: string;
}

export const HtmlSandboxViewer: React.FC<HtmlSandboxViewerProps> = ({
  file,
  virtualPath,
}) => {
  const [htmlText, setHtmlText] = useState<string>(file.content ?? '');
  const [mode, setMode] = useState<'preview' | 'source'>('preview');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (file.content !== undefined) {
      setHtmlText(file.content);
      return;
    }
    const loadBlob = async () => {
      const blob = await getFileBlob(file.id);
      if (blob && !cancelled) {
        setHtmlText(await blob.text());
      } else if (file.assetUrl && !cancelled) {
        const res = await fetch(file.assetUrl);
        if (res.ok && !cancelled) {
          setHtmlText(await res.text());
        }
      }
    };
    void loadBlob();
    return () => {
      cancelled = true;
    };
  }, [file.id, file.content, file.assetUrl]);

  // Inject strict CSP meta + safe base to keep document isolated inside opaque-origin sandbox
  const sandboxedSrcDoc = useMemo(() => {
    const cspMeta =
      '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' \'unsafe-inline\' data: blob:; navigate-to \'none\'; form-action \'none\';">';
    if (/<head[\s>]/i.test(htmlText)) {
      return htmlText.replace(/<head([^>]*)>/i, `<head$1>${cspMeta}`);
    }
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/>${cspMeta}</head><body>${htmlText}</body></html>`;
  }, [htmlText]);

  return (
    <div className="vfs-viewer-shell">
      <div className="vfs-viewer-toolbar">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium shrink-0">
            Sandboxed
          </span>
          <div className="vfs-viewer-input flex-1 min-w-0 flex items-center truncate font-mono text-[11px] opacity-85">
            file://{virtualPath || `/${file.name}`}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="vfs-viewer-btn"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Reload
          </button>
          <button
            type="button"
            className="vfs-viewer-btn"
            onClick={() => setMode((m) => (m === 'preview' ? 'source' : 'preview'))}
          >
            {mode === 'preview' ? 'View Source' : 'Rendered View'}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 bg-white dark:bg-[#1e1e1e] overflow-hidden">
        {mode === 'preview' ? (
          <iframe
            key={reloadKey}
            title={`Sandboxed HTML Preview: ${file.name}`}
            srcDoc={sandboxedSrcDoc}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            className="w-full h-full border-0 bg-white"
          />
        ) : (
          <div className="w-full h-full overflow-auto p-4 select-text">
            <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-label select-text">
              {htmlText}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
