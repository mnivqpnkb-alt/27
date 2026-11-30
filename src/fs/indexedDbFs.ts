/**
 * Persistent IndexedDB Virtual File System backend for macOS 27 Simulator.
 * Stores directory structure, file metadata, desktop icon positions, and binary
 * Blobs separately from temporary Service Worker caches and localStorage.
 */

import {
  getUniqueFilename,
  parseFilename,
  resolveFileMetadata,
  validateFilename,
} from '../os/fileTypesAndApps';

export interface VfsNode {
  id: string;
  parentId: string | null;
  name: string;
  kind: 'folder' | 'file' | 'app';
  mime?: string;
  size?: number;
  content?: string;
  assetUrl?: string;
  hasBlob?: boolean;
  appId?: string;
  tags?: string[];
  trashed?: boolean;
  created: number;
  modified: number;
}

export interface VfsPersistedState {
  key: 'vfs';
  nodes: Record<string, VfsNode>;
  desktopPositions: Record<string, { x: number; y: number }>;
  desktopIconSize: number;
  updatedAt: number;
}

export interface VfsStoreLike {
  getState: () => {
    nodes: Record<string, VfsNode>;
    desktopPositions: Record<string, { x: number; y: number }>;
    desktopIconSize: number;
    uniqueName: (parentId: string, name: string) => string;
    childrenOf: (parentId: string) => VfsNode[];
    mkdir: (parentId: string, name?: string) => string;
    touch: (parentId: string, name: string, content?: string) => string;
    move: (id: string, destFolderId: string) => void;
    duplicate: (id: string) => string | null;
  };
  setState: (partial: Partial<{
    nodes: Record<string, VfsNode>;
    desktopPositions: Record<string, { x: number; y: number }>;
    desktopIconSize: number;
  }>) => void;
  subscribe: (
    listener: (
      state: {
        nodes: Record<string, VfsNode>;
        desktopPositions: Record<string, { x: number; y: number }>;
        desktopIconSize: number;
      },
      prev: {
        nodes: Record<string, VfsNode>;
        desktopPositions: Record<string, { x: number; y: number }>;
        desktopIconSize: number;
      }
    ) => void
  ) => () => void;
}

const DB_NAME = 'macos27-vfs';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_BLOBS = 'blobs';

let dbPromise: Promise<IDBDatabase> | null = null;
const objectUrlCache = new Map<string, string>();
let copiedNodeIds: string[] = [];
let persistTimer: number | null = null;
let vfsStoreRef: VfsStoreLike | null = null;
let isHydrating = false;

function openVfsDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
  return dbPromise;
}

function txPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function serializeNodesForStorage(
  nodes: Record<string, VfsNode>
): Record<string, VfsNode> {
  const clean: Record<string, VfsNode> = {};
  for (const [id, node] of Object.entries(nodes)) {
    const copy: VfsNode = { ...node };
    if (copy.assetUrl?.startsWith('blob:')) {
      // Ephemeral blob URLs are rehydrated from IndexedDB blobs store on load
      delete copy.assetUrl;
      copy.hasBlob = true;
    }
    clean[id] = copy;
  }
  return clean;
}

export async function saveFileBlob(
  nodeId: string,
  blob: Blob
): Promise<string> {
  const prevUrl = objectUrlCache.get(nodeId);
  if (prevUrl) {
    URL.revokeObjectURL(prevUrl);
  }
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(nodeId, url);

  try {
    const db = await openVfsDb();
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    await txPromise(
      tx.objectStore(STORE_BLOBS).put({
        id: nodeId,
        blob,
        mime: blob.type,
        size: blob.size,
        updatedAt: Date.now(),
      })
    );
  } catch (err) {
    handleStorageError(err);
    URL.revokeObjectURL(url);
    objectUrlCache.delete(nodeId);
    throw err;
  }
  return url;
}

export async function getFileBlob(nodeId: string): Promise<Blob | null> {
  try {
    const db = await openVfsDb();
    const tx = db.transaction(STORE_BLOBS, 'readonly');
    const rec = await txPromise<{ id: string; blob: Blob } | undefined>(
      tx.objectStore(STORE_BLOBS).get(nodeId)
    );
    return rec?.blob ?? null;
  } catch {
    return null;
  }
}

export async function deleteFileBlob(nodeId: string): Promise<void> {
  const prevUrl = objectUrlCache.get(nodeId);
  if (prevUrl) {
    URL.revokeObjectURL(prevUrl);
    objectUrlCache.delete(nodeId);
  }
  try {
    const db = await openVfsDb();
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    await txPromise(tx.objectStore(STORE_BLOBS).delete(nodeId));
  } catch {
    // ignore cleanup failure
  }
}

function handleStorageError(err: unknown): string {
  const isQuota =
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
  const msg = isQuota
    ? 'Storage quota exceeded. Free up space in Trash or remove large files.'
    : 'Storage write could not be persisted cleanly.';
  console.warn('[VFS]', msg, err);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('macos-vfs-error', { detail: { message: msg, isQuota } }));
  }
  return msg;
}

async function persistNow(): Promise<void> {
  if (!vfsStoreRef || isHydrating) return;
  const { nodes, desktopPositions, desktopIconSize } = vfsStoreRef.getState();
  try {
    const db = await openVfsDb();
    const tx = db.transaction(STORE_STATE, 'readwrite');
    const payload: VfsPersistedState = {
      key: 'vfs',
      nodes: serializeNodesForStorage(nodes),
      desktopPositions: { ...desktopPositions },
      desktopIconSize,
      updatedAt: Date.now(),
    };
    await txPromise(tx.objectStore(STORE_STATE).put(payload));
  } catch (err) {
    handleStorageError(err);
  }
}

function schedulePersist(): void {
  if (isHydrating) return;
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
  }
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    void persistNow();
  }, 150);
}

function ensureSystemFolders(nodes: Record<string, VfsNode>): Record<string, VfsNode> {
  const now = Date.now();
  const next = { ...nodes };
  if (!next.movies) {
    next.movies = {
      id: 'movies',
      parentId: 'home',
      name: 'Movies',
      kind: 'folder',
      created: now,
      modified: now,
    };
  }
  return next;
}

export async function hydrateVfsStore(store: VfsStoreLike): Promise<void> {
  vfsStoreRef = store;

  store.subscribe((state, prev) => {
    if (
      state.nodes !== prev.nodes ||
      state.desktopPositions !== prev.desktopPositions ||
      state.desktopIconSize !== prev.desktopIconSize
    ) {
      schedulePersist();
    }
  });

  try {
    const db = await openVfsDb();
    const tx = db.transaction([STORE_STATE, STORE_BLOBS], 'readonly');
    const persisted = await txPromise<VfsPersistedState | undefined>(
      tx.objectStore(STORE_STATE).get('vfs')
    );

    if (persisted?.nodes?.root) {
      const allBlobs = await txPromise<Array<{ id: string; blob: Blob; size?: number }>>(
        tx.objectStore(STORE_BLOBS).getAll()
      );
      const blobMap = new Map<string, { blob: Blob; size: number }>();
      for (const item of allBlobs) {
        if (item?.id && item.blob) {
          blobMap.set(item.id, { blob: item.blob, size: item.size ?? item.blob.size });
        }
      }

      const hydratedNodes = ensureSystemFolders(persisted.nodes);
      for (const [id, node] of Object.entries(hydratedNodes)) {
        const entry = blobMap.get(id);
        if (entry) {
          const prevUrl = objectUrlCache.get(id);
          if (prevUrl) URL.revokeObjectURL(prevUrl);
          const url = URL.createObjectURL(entry.blob);
          objectUrlCache.set(id, url);
          hydratedNodes[id] = {
            ...node,
            assetUrl: url,
            hasBlob: true,
            size: node.size ?? entry.size,
          };
        } else if (node.kind === 'app') {
          delete hydratedNodes[id];
        }
      }

      isHydrating = true;
      store.setState({
        nodes: hydratedNodes,
        desktopPositions: persisted.desktopPositions ?? {},
        desktopIconSize: persisted.desktopIconSize ?? 48,
      });
      isHydrating = false;
      return;
    }

    // First run: ensure `movies` exists and persist initial state to IndexedDB
    const initial = ensureSystemFolders(store.getState().nodes);
    isHydrating = true;
    store.setState({ nodes: initial });
    isHydrating = false;
    await persistNow();
  } catch (err) {
    console.warn('[VFS] IndexedDB hydration fallback active:', err);
  }
}

export async function ingestFilesIntoFolder(
  targetFolderId: string,
  files: FileList | File[]
): Promise<string[]> {
  if (!vfsStoreRef) return [];
  const list = Array.from(files);
  if (list.length === 0) return [];

  const createdIds: string[] = [];
  const state = vfsStoreRef.getState();
  const targetFolder = state.nodes[targetFolderId];
  if (!targetFolder || targetFolder.kind !== 'folder' || targetFolder.trashed) {
    return [];
  }

  const nextNodes: Record<string, VfsNode> = { ...state.nodes };

  for (const file of list) {
    const rawName = (file.name || 'untitled').replace(/[/\0]/g, '_');
    const validated = validateFilename(rawName);
    const safeBaseName = validated.valid ? validated.name : 'untitled';

    const existingNames = new Set(
      Object.values(nextNodes)
        .filter((n) => n.parentId === targetFolderId && !n.trashed)
        .map((n) => n.name)
    );
    const finalName = getUniqueFilename(existingNames, safeBaseName, 'file');
    const meta = resolveFileMetadata(finalName, file.type);

    const nodeId = `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();

    try {
      if (meta.isTextReadable && file.size <= 5 * 1024 * 1024) {
        const text = await file.text();
        nextNodes[nodeId] = {
          id: nodeId,
          parentId: targetFolderId,
          name: finalName,
          kind: 'file',
          mime: meta.mime,
          size: file.size,
          content: text,
          created: now,
          modified: file.lastModified || now,
        };
      } else {
        const assetUrl = await saveFileBlob(nodeId, file);
        nextNodes[nodeId] = {
          id: nodeId,
          parentId: targetFolderId,
          name: finalName,
          kind: 'file',
          mime: meta.mime,
          size: file.size,
          assetUrl,
          hasBlob: true,
          created: now,
          modified: file.lastModified || now,
        };
      }
      createdIds.push(nodeId);
    } catch (err) {
      handleStorageError(err);
      // Roll back partial blob if any
      await deleteFileBlob(nodeId);
    }
  }

  if (createdIds.length > 0) {
    vfsStoreRef.setState({ nodes: nextNodes });
    await persistNow();
  }
  return createdIds;
}

export function promptUploadFiles(targetFolderId: string): Promise<string[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    // Do NOT set input.accept so users can import ANY file type / unknown extension
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      window.setTimeout(() => input.remove(), 500);
    };
    const finish = (ids: string[]) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ids);
    };

    input.onchange = async () => {
      try {
        if (input.files && input.files.length > 0) {
          const ids = await ingestFilesIntoFolder(targetFolderId, input.files);
          finish(ids);
        } else {
          finish([]);
        }
      } catch (err) {
        handleStorageError(err);
        finish([]);
      }
    };

    input.oncancel = () => finish([]);
    input.click();
  });
}

export function copyNodeIds(ids: string[]): void {
  copiedNodeIds = ids.filter(Boolean);
}

export function getCopiedNodeIds(): string[] {
  return copiedNodeIds;
}

export async function pasteCopiedNodes(targetFolderId: string): Promise<string[]> {
  if (!vfsStoreRef || copiedNodeIds.length === 0) return [];
  const state = vfsStoreRef.getState();
  const nextNodes: Record<string, VfsNode> = { ...state.nodes };
  const pastedIds: string[] = [];

  const copyRecursive = async (srcId: string, destParentId: string): Promise<string | null> => {
    const src = state.nodes[srcId];
    if (!src || src.trashed) return null;

    const existingNames = new Set(
      Object.values(nextNodes)
        .filter((n) => n.parentId === destParentId && !n.trashed)
        .map((n) => n.name)
    );

    let name = src.name;
    if (existingNames.has(name)) {
      const parsed = src.kind === 'folder' ? null : parseFilename(name);
      const copyBase = parsed ? `${parsed.stem} copy${parsed.dotSuffix}` : `${name} copy`;
      name = getUniqueFilename(existingNames, copyBase, src.kind === 'folder' ? 'folder' : 'file');
    }

    const newId = `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();

    let assetUrl = src.assetUrl;
    if (src.hasBlob || src.assetUrl?.startsWith('blob:')) {
      const blob = await getFileBlob(srcId);
      if (blob) {
        assetUrl = await saveFileBlob(newId, blob);
      }
    }

    nextNodes[newId] = {
      ...src,
      id: newId,
      parentId: destParentId,
      name,
      mime: src.mime,
      size: src.size,
      tags: src.tags ? [...src.tags] : undefined,
      assetUrl,
      created: now,
      modified: now,
      trashed: false,
    };

    if (src.kind === 'folder') {
      const children = Object.values(state.nodes).filter(
        (c) => c.parentId === srcId && !c.trashed
      );
      for (const child of children) {
        await copyRecursive(child.id, newId);
      }
    }

    return newId;
  };

  for (const id of copiedNodeIds) {
    const created = await copyRecursive(id, targetFolderId);
    if (created) pastedIds.push(created);
  }

  if (pastedIds.length > 0) {
    vfsStoreRef.setState({ nodes: nextNodes });
    await persistNow();
  }
  return pastedIds;
}

export async function permanentlyDeleteNode(nodeId: string): Promise<void> {
  if (!vfsStoreRef) return;
  const state = vfsStoreRef.getState();
  const nextNodes = { ...state.nodes };
  const toDelete = new Set<string>([nodeId]);

  // Collect descendants if folder
  let added = true;
  while (added) {
    added = false;
    for (const node of Object.values(nextNodes)) {
      if (node.parentId && toDelete.has(node.parentId) && !toDelete.has(node.id)) {
        toDelete.add(node.id);
        added = true;
      }
    }
  }

  for (const id of toDelete) {
    delete nextNodes[id];
    await deleteFileBlob(id);
  }

  vfsStoreRef.setState({ nodes: nextNodes });
  await persistNow();
}

export async function emptyTrashWithBlobs(): Promise<void> {
  if (!vfsStoreRef) return;
  const state = vfsStoreRef.getState();
  const nextNodes = { ...state.nodes };
  for (const [id, node] of Object.entries(nextNodes)) {
    if (node.trashed) {
      delete nextNodes[id];
      await deleteFileBlob(id);
    }
  }
  vfsStoreRef.setState({ nodes: nextNodes });
  await persistNow();
}

export async function getStorageSummary(): Promise<{
  usedBytes: number;
  quotaBytes: number | null;
  fileCount: number;
}> {
  const nodes = vfsStoreRef?.getState().nodes ?? {};
  let usedBytes = 0;
  let fileCount = 0;
  for (const node of Object.values(nodes)) {
    if (node.kind === 'file' && !node.trashed) {
      fileCount++;
      usedBytes += node.size ?? (node.content ? node.content.length : 0);
    }
  }

  let quotaBytes: number | null = null;
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
    }
  } catch {
    // ignore
  }

  return { usedBytes, quotaBytes, fileCount };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export interface VfsBridge {
  hydrate: typeof hydrateVfsStore;
  upload: typeof promptUploadFiles;
  ingestFiles: typeof ingestFilesIntoFolder;
  copyNodes: typeof copyNodeIds;
  getCopiedNodes: typeof getCopiedNodeIds;
  pasteTo: typeof pasteCopiedNodes;
  deletePermanent: typeof permanentlyDeleteNode;
  emptyTrash: typeof emptyTrashWithBlobs;
  getBlob: typeof getFileBlob;
  saveBlob: typeof saveFileBlob;
  getStorageSummary: typeof getStorageSummary;
  formatBytes: typeof formatBytes;
}

declare global {
  interface Window {
    __MACOS_VFS__?: VfsBridge;
  }
}

export function installVfsBridge(): VfsBridge {
  const bridge: VfsBridge = {
    hydrate: hydrateVfsStore,
    upload: promptUploadFiles,
    ingestFiles: ingestFilesIntoFolder,
    copyNodes: copyNodeIds,
    getCopiedNodes: getCopiedNodeIds,
    pasteTo: pasteCopiedNodes,
    deletePermanent: permanentlyDeleteNode,
    emptyTrash: emptyTrashWithBlobs,
    getBlob: getFileBlob,
    saveBlob: saveFileBlob,
    getStorageSummary,
    formatBytes,
  };
  window.__MACOS_VFS__ = bridge;
  return bridge;
}
