import React from 'react';
import type { VfsNode } from '../../fs/indexedDbFs';
import { formatBytes, getFileBlob } from '../../fs/indexedDbFs';

interface UnsupportedFileViewerProps {
  file: VfsNode;
}

export const UnsupportedFileViewer: React.FC<UnsupportedFileViewerProps> = ({
  file,
}) => {
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx > 0 ? file.name.slice(dotIdx + 1).toUpperCase() : 'None';
  const size = file.size ?? (file.content ? file.content.length : 0);

  const handleDownload = async () => {
    let url = file.assetUrl ?? '';
    let revokeAfter = false;
    if (!url) {
      const blob = await getFileBlob(file.id);
      if (blob) {
        url = URL.createObjectURL(blob);
        revokeAfter = true;
      } else if (file.content !== undefined) {
        const b = new Blob([file.content], { type: file.mime ?? 'application/octet-stream' });
        url = URL.createObjectURL(b);
        revokeAfter = true;
      }
    }
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    if (revokeAfter) {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 flex flex-col items-center justify-center">
      <div className="surface-content border border-separator rounded-[14px] shadow-sm w-full max-w-[460px] p-7 text-center">
        <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-black/5 dark:bg-white/10 grid place-items-center text-[20px] font-semibold text-label-2">
          ?
        </div>
        <h2 className="text-[15px] font-semibold text-label break-all">
          {file.name}
        </h2>
        <p className="text-[12px] text-label-2 mt-1">
          Extension: <strong>.{ext}</strong> · Size: <strong>{formatBytes(size)}</strong>
          {file.mime ? ` · ${file.mime}` : ''}
        </p>
        <p className="mt-3 text-[12.5px] text-label-2 leading-relaxed">
          This file format cannot be opened or rendered natively inside the macOS 27
          web simulator.
        </p>
        {(file.assetUrl || file.hasBlob || file.content !== undefined) && (
          <button
            type="button"
            onClick={handleDownload}
            className="vfs-viewer-btn mt-4 mx-auto"
          >
            Download to Device
          </button>
        )}
      </div>
    </div>
  );
};
