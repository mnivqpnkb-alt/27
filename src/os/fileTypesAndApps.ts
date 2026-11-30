/**
 * Advanced Filename Parsing, Validation, MIME Detection & Extensible
 * Default Application Association Registry for macOS 27 Simulator.
 */

export interface ParsedFilename {
  name: string;
  stem: string;
  extension: string;
  dotSuffix: string;
  compoundExtension: string;
  hasExtension: boolean;
  isDotfile: boolean;
}

export interface FilenameValidation {
  valid: boolean;
  name: string;
  error?: string;
}

export interface FileMetadataInfo {
  extension: string;
  mime: string;
  kindLabel: string;
  category: 'text' | 'code' | 'image' | 'audio' | 'video' | 'pdf' | 'html' | 'archive' | 'generic';
  isTextReadable: boolean;
  isKnownType: boolean;
}

export interface AppAssociationEntry {
  appId: string;
  displayName: string;
  supportedExtensions: string[];
  supportedMimeTypes: string[];
  capabilities: Array<'open' | 'view' | 'edit' | 'play' | 'extract'>;
  defaultPriority: number;
  preferredExtensions?: string[];
}

export interface CompatibleAppMatch {
  appId: string;
  displayName: string;
  capabilities: Array<'open' | 'view' | 'edit' | 'play' | 'extract'>;
  isDefault: boolean;
}

export interface AppRegistryBridge {
  parseFilename: typeof parseFilename;
  validateFilename: typeof validateFilename;
  getUniqueFilename: typeof getUniqueFilename;
  resolveFileMetadata: typeof resolveFileMetadata;
  isTextReadableFile: typeof isTextReadableFile;
  registerMimeExtension: typeof registerMimeExtension;
  registerAppAssociation: typeof registerAppAssociation;
  getCompatibleApps: typeof getCompatibleApps;
  getDefaultApp: typeof getDefaultApp;
  setDefaultAppForExtension: typeof setDefaultAppForExtension;
  getDefaultOverrides: typeof getDefaultOverrides;
  syncInstalledChecker: (fn: (appId: string) => boolean) => void;
}

declare global {
  interface Window {
    __MACOS_FILE_REGISTRY__?: AppRegistryBridge;
  }
}

const DEFAULT_APPS_STORAGE_KEY = 'macos27:default-apps';

const TEXT_EXTENSIONS = new Set<string>([
  'txt', 'md', 'markdown', 'rtf', 'log', 'csv', 'tsv', 'json', 'jsonc',
  'xml', 'css', 'scss', 'less', 'js', 'mjs', 'cjs', 'ts', 'mts', 'cts',
  'jsx', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'cpp',
  'cc', 'h', 'hpp', 'sh', 'bash', 'zsh', 'fish', 'yaml', 'yml', 'ini',
  'toml', 'sql', 'conf', 'cfg', 'env', 'gitignore', 'svg', 'html', 'htm',
]);

const MIME_DEFINITIONS: Record<
  string,
  { mime: string; kindLabel: string; category: FileMetadataInfo['category'] }
> = {
  txt: { mime: 'text/plain', kindLabel: 'Plain Text Document', category: 'text' },
  md: { mime: 'text/markdown', kindLabel: 'Markdown Document', category: 'text' },
  markdown: { mime: 'text/markdown', kindLabel: 'Markdown Document', category: 'text' },
  rtf: { mime: 'application/rtf', kindLabel: 'Rich Text Document', category: 'text' },
  log: { mime: 'text/plain', kindLabel: 'Log File', category: 'text' },
  csv: { mime: 'text/csv', kindLabel: 'CSV Spreadsheet', category: 'text' },
  tsv: { mime: 'text/tab-separated-values', kindLabel: 'TSV Data', category: 'text' },
  json: { mime: 'application/json', kindLabel: 'JSON File', category: 'code' },
  jsonc: { mime: 'application/json', kindLabel: 'JSON with Comments', category: 'code' },
  xml: { mime: 'application/xml', kindLabel: 'XML Document', category: 'code' },
  css: { mime: 'text/css', kindLabel: 'CSS Stylesheet', category: 'code' },
  scss: { mime: 'text/x-scss', kindLabel: 'SCSS Stylesheet', category: 'code' },
  less: { mime: 'text/x-less', kindLabel: 'LESS Stylesheet', category: 'code' },
  js: { mime: 'text/javascript', kindLabel: 'JavaScript Source', category: 'code' },
  mjs: { mime: 'text/javascript', kindLabel: 'ES Module JavaScript', category: 'code' },
  cjs: { mime: 'text/javascript', kindLabel: 'CommonJS Script', category: 'code' },
  ts: { mime: 'text/typescript', kindLabel: 'TypeScript Source', category: 'code' },
  mts: { mime: 'text/typescript', kindLabel: 'TypeScript Module', category: 'code' },
  cts: { mime: 'text/typescript', kindLabel: 'CommonJS TypeScript', category: 'code' },
  jsx: { mime: 'text/jsx', kindLabel: 'JSX Source', category: 'code' },
  tsx: { mime: 'text/tsx', kindLabel: 'TSX Source', category: 'code' },
  py: { mime: 'text/x-python', kindLabel: 'Python Script', category: 'code' },
  rb: { mime: 'text/x-ruby', kindLabel: 'Ruby Script', category: 'code' },
  go: { mime: 'text/x-go', kindLabel: 'Go Source', category: 'code' },
  rs: { mime: 'text/x-rustsrc', kindLabel: 'Rust Source', category: 'code' },
  java: { mime: 'text/x-java-source', kindLabel: 'Java Source', category: 'code' },
  swift: { mime: 'text/x-swift', kindLabel: 'Swift Source', category: 'code' },
  c: { mime: 'text/x-c', kindLabel: 'C Source', category: 'code' },
  cpp: { mime: 'text/x-c++', kindLabel: 'C++ Source', category: 'code' },
  cc: { mime: 'text/x-c++', kindLabel: 'C++ Source', category: 'code' },
  h: { mime: 'text/x-c', kindLabel: 'C Header', category: 'code' },
  hpp: { mime: 'text/x-c++', kindLabel: 'C++ Header', category: 'code' },
  sh: { mime: 'application/x-sh', kindLabel: 'Shell Script', category: 'code' },
  bash: { mime: 'application/x-sh', kindLabel: 'Bash Script', category: 'code' },
  zsh: { mime: 'application/x-sh', kindLabel: 'Zsh Script', category: 'code' },
  yaml: { mime: 'application/yaml', kindLabel: 'YAML Document', category: 'code' },
  yml: { mime: 'application/yaml', kindLabel: 'YAML Document', category: 'code' },
  ini: { mime: 'text/plain', kindLabel: 'Configuration File', category: 'code' },
  toml: { mime: 'application/toml', kindLabel: 'TOML Configuration', category: 'code' },
  sql: { mime: 'application/sql', kindLabel: 'SQL Script', category: 'code' },
  conf: { mime: 'text/plain', kindLabel: 'Configuration File', category: 'code' },
  cfg: { mime: 'text/plain', kindLabel: 'Configuration File', category: 'code' },
  env: { mime: 'text/plain', kindLabel: 'Environment File', category: 'code' },
  html: { mime: 'text/html', kindLabel: 'HTML Document', category: 'html' },
  htm: { mime: 'text/html', kindLabel: 'HTML Document', category: 'html' },
  pdf: { mime: 'application/pdf', kindLabel: 'PDF Document', category: 'pdf' },
  png: { mime: 'image/png', kindLabel: 'PNG Image', category: 'image' },
  jpg: { mime: 'image/jpeg', kindLabel: 'JPEG Image', category: 'image' },
  jpeg: { mime: 'image/jpeg', kindLabel: 'JPEG Image', category: 'image' },
  gif: { mime: 'image/gif', kindLabel: 'GIF Image', category: 'image' },
  webp: { mime: 'image/webp', kindLabel: 'WebP Image', category: 'image' },
  svg: { mime: 'image/svg+xml', kindLabel: 'SVG Vector Image', category: 'image' },
  bmp: { mime: 'image/bmp', kindLabel: 'Bitmap Image', category: 'image' },
  ico: { mime: 'image/x-icon', kindLabel: 'Icon File', category: 'image' },
  avif: { mime: 'image/avif', kindLabel: 'AVIF Image', category: 'image' },
  heic: { mime: 'image/heic', kindLabel: 'HEIC Image', category: 'image' },
  mp3: { mime: 'audio/mpeg', kindLabel: 'MP3 Audio', category: 'audio' },
  wav: { mime: 'audio/wav', kindLabel: 'WAV Audio', category: 'audio' },
  m4a: { mime: 'audio/mp4', kindLabel: 'MPEG-4 Audio', category: 'audio' },
  ogg: { mime: 'audio/ogg', kindLabel: 'Ogg Audio', category: 'audio' },
  aac: { mime: 'audio/aac', kindLabel: 'AAC Audio', category: 'audio' },
  flac: { mime: 'audio/flac', kindLabel: 'FLAC Audio', category: 'audio' },
  mp4: { mime: 'video/mp4', kindLabel: 'MPEG-4 Movie', category: 'video' },
  mov: { mime: 'video/quicktime', kindLabel: 'QuickTime Movie', category: 'video' },
  webm: { mime: 'video/webm', kindLabel: 'WebM Video', category: 'video' },
  mkv: { mime: 'video/x-matroska', kindLabel: 'Matroska Video', category: 'video' },
  m4v: { mime: 'video/x-m4v', kindLabel: 'M4V Video', category: 'video' },
  ogv: { mime: 'video/ogg', kindLabel: 'Ogg Video', category: 'video' },
  zip: { mime: 'application/zip', kindLabel: 'ZIP Archive', category: 'archive' },
  tar: { mime: 'application/x-tar', kindLabel: 'TAR Archive', category: 'archive' },
  gz: { mime: 'application/gzip', kindLabel: 'Gzip Archive', category: 'archive' },
  tgz: { mime: 'application/gzip', kindLabel: 'Compressed TAR Archive', category: 'archive' },
  rar: { mime: 'application/vnd.rar', kindLabel: 'RAR Archive', category: 'archive' },
  '7z': { mime: 'application/x-7z-compressed', kindLabel: '7-Zip Archive', category: 'archive' },
  bin: { mime: 'application/octet-stream', kindLabel: 'Binary Data', category: 'generic' },
  dat: { mime: 'application/octet-stream', kindLabel: 'Data File', category: 'generic' },
  wasm: { mime: 'application/wasm', kindLabel: 'WebAssembly Module', category: 'generic' },
  iso: { mime: 'application/x-iso9660-image', kindLabel: 'Disk Image', category: 'generic' },
};

const APP_REGISTRY: AppAssociationEntry[] = [
  {
    appId: 'textedit',
    displayName: 'TextEdit',
    supportedExtensions: [
      'txt', 'md', 'markdown', 'rtf', 'log', 'csv', 'tsv', 'json', 'jsonc',
      'xml', 'css', 'scss', 'less', 'js', 'mjs', 'cjs', 'ts', 'mts', 'cts',
      'jsx', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'cpp',
      'cc', 'h', 'hpp', 'sh', 'bash', 'zsh', 'fish', 'yaml', 'yml', 'ini',
      'toml', 'sql', 'conf', 'cfg', 'env', 'html', 'htm', 'svg',
    ],
    supportedMimeTypes: [
      'text/*',
      'application/json',
      'application/xml',
      'application/rtf',
      'application/javascript',
      'application/x-sh',
      'application/yaml',
      'application/toml',
      'application/sql',
      'image/svg+xml',
    ],
    capabilities: ['open', 'view', 'edit'],
    defaultPriority: 10,
    preferredExtensions: [
      'txt', 'md', 'markdown', 'rtf', 'log', 'csv', 'tsv', 'json', 'jsonc',
      'xml', 'css', 'scss', 'less', 'js', 'mjs', 'cjs', 'ts', 'mts', 'cts',
      'jsx', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'cpp',
      'cc', 'h', 'hpp', 'sh', 'bash', 'zsh', 'fish', 'yaml', 'yml', 'ini',
      'toml', 'sql', 'conf', 'cfg', 'env',
    ],
  },
  {
    appId: 'preview',
    displayName: 'Preview',
    supportedExtensions: [
      'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'svg', 'avif', 'heic',
      'pdf', 'html', 'htm', 'md', 'markdown', 'txt', 'rtf', 'log', 'csv', 'json',
      'xml', 'css', 'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h',
      'hpp', 'sh', 'yaml', 'yml',
    ],
    supportedMimeTypes: [
      'image/*',
      'application/pdf',
      'text/html',
      'text/*',
      'application/json',
      'application/xml',
    ],
    capabilities: ['open', 'view'],
    defaultPriority: 20,
    preferredExtensions: [
      'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'svg', 'avif', 'heic',
      'pdf', 'html', 'htm',
    ],
  },
  {
    appId: 'music',
    displayName: 'Music',
    supportedExtensions: ['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'],
    supportedMimeTypes: ['audio/*'],
    capabilities: ['open', 'play'],
    defaultPriority: 10,
    preferredExtensions: ['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'],
  },
  {
    appId: 'quicktime',
    displayName: 'QuickTime Player',
    supportedExtensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'ogv'],
    supportedMimeTypes: ['video/*'],
    capabilities: ['open', 'play'],
    defaultPriority: 10,
    preferredExtensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'ogv'],
  },
  {
    appId: 'finder',
    displayName: 'Finder',
    supportedExtensions: ['zip'],
    supportedMimeTypes: ['application/zip'],
    capabilities: ['open', 'extract'],
    defaultPriority: 10,
    preferredExtensions: ['zip'],
  },
];

let installedCheckerFn: (appId: string) => boolean = () => true;

export function syncInstalledChecker(fn: (appId: string) => boolean): void {
  installedCheckerFn = fn;
}

export function validateFilename(rawName: string): FilenameValidation {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, name: '', error: 'Filename cannot be empty.' };
  }
  if (trimmed === '.' || trimmed === '..') {
    return { valid: false, name: trimmed, error: 'Filename cannot be "." or "..".' };
  }
  if (trimmed.includes('/') || trimmed.includes('\0')) {
    return {
      valid: false,
      name: trimmed,
      error: 'Filename cannot contain "/" or null characters.',
    };
  }
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed.charCodeAt(i) < 32) {
      return {
        valid: false,
        name: trimmed,
        error: 'Filename cannot contain control characters.',
      };
    }
  }
  return { valid: true, name: trimmed };
}

export function parseFilename(rawName: string): ParsedFilename {
  const name = rawName.trim();
  const isDotfile = name.startsWith('.') && name.indexOf('.', 1) === -1;
  if (!name || isDotfile) {
    return {
      name,
      stem: name,
      extension: '',
      dotSuffix: '',
      compoundExtension: '',
      hasExtension: false,
      isDotfile: name.startsWith('.'),
    };
  }

  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === name.length - 1) {
    return {
      name,
      stem: name,
      extension: '',
      dotSuffix: '',
      compoundExtension: '',
      hasExtension: false,
      isDotfile: false,
    };
  }

  const stem = name.slice(0, lastDot);
  const extension = name.slice(lastDot + 1).toLowerCase();
  const dotSuffix = name.slice(lastDot);

  // Detect compound extensions like .tar.gz or .config.ts when useful for UI
  const prevDot = stem.lastIndexOf('.');
  const secondPart = prevDot > 0 ? stem.slice(prevDot + 1).toLowerCase() : '';
  const compoundExtension =
    secondPart && (secondPart === 'tar' || secondPart === 'config' || secondPart === 'd')
      ? `${secondPart}.${extension}`
      : extension;

  return {
    name,
    stem,
    extension,
    dotSuffix,
    compoundExtension,
    hasExtension: true,
    isDotfile: name.startsWith('.'),
  };
}

export function getUniqueFilename(
  existingNames: Iterable<string>,
  desiredName: string,
  kind: 'file' | 'folder' = 'file'
): string {
  const existing = new Set(existingNames);
  if (!existing.has(desiredName)) return desiredName;

  const parsed = kind === 'folder' ? null : parseFilename(desiredName);
  const stem = parsed ? parsed.stem : desiredName;
  const suffix = parsed ? parsed.dotSuffix : '';

  for (let i = 2; i < 10000; i++) {
    const candidate = `${stem} ${i}${suffix}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${stem} ${Date.now()}${suffix}`;
}

export function registerMimeExtension(
  extension: string,
  mime: string,
  kindLabel?: string,
  category: FileMetadataInfo['category'] = 'generic'
): void {
  const ext = extension.replace(/^\./, '').trim().toLowerCase();
  if (!ext || !mime) return;
  MIME_DEFINITIONS[ext] = {
    mime,
    kindLabel: kindLabel || `${ext.toUpperCase()} File`,
    category,
  };
}

export function resolveFileMetadata(
  filename: string,
  providedMime?: string
): FileMetadataInfo {
  const parsed = parseFilename(filename);
  const ext = parsed.extension;
  const known = ext ? MIME_DEFINITIONS[ext] : undefined;

  const normalizedProvided =
    providedMime && providedMime.trim() && providedMime !== 'application/octet-stream'
      ? providedMime.trim()
      : '';

  if (known) {
    const mime = normalizedProvided || known.mime;
    return {
      extension: ext,
      mime,
      kindLabel: known.kindLabel,
      category: known.category,
      isTextReadable:
        TEXT_EXTENSIONS.has(ext) ||
        mime.startsWith('text/') ||
        mime === 'application/json' ||
        mime === 'application/xml' ||
        mime === 'image/svg+xml',
      isKnownType: true,
    };
  }

  // Handle genuine browser MIME even for uncommon extensions (e.g. audio/*, video/*, image/*)
  if (normalizedProvided) {
    const category: FileMetadataInfo['category'] = normalizedProvided.startsWith('image/')
      ? 'image'
      : normalizedProvided.startsWith('audio/')
        ? 'audio'
        : normalizedProvided.startsWith('video/')
          ? 'video'
          : normalizedProvided === 'application/pdf'
            ? 'pdf'
            : normalizedProvided === 'text/html'
              ? 'html'
              : normalizedProvided.startsWith('text/') ||
                  normalizedProvided === 'application/json' ||
                  normalizedProvided === 'application/xml'
                ? 'text'
                : 'generic';

    return {
      extension: ext,
      mime: normalizedProvided,
      kindLabel: ext ? `${ext.toUpperCase()} File` : 'Document',
      category,
      isTextReadable: category === 'text' || category === 'html',
      isKnownType: category !== 'generic',
    };
  }

  return {
    extension: ext,
    mime: 'application/octet-stream',
    kindLabel: ext ? `${ext.toUpperCase()} File` : 'Generic File',
    category: 'generic',
    isTextReadable: false,
    isKnownType: false,
  };
}

export function isTextReadableFile(filename: string, mime?: string): boolean {
  return resolveFileMetadata(filename, mime).isTextReadable;
}

export function getDefaultOverrides(): Record<string, string> {
  try {
    const raw = window.localStorage?.getItem(DEFAULT_APPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setDefaultAppForExtension(extension: string, appId: string): boolean {
  const ext = extension.replace(/^\./, '').trim().toLowerCase();
  if (!ext) return false;
  const entry = APP_REGISTRY.find((app) => app.appId === appId);
  if (!entry) return false;

  try {
    const current = getDefaultOverrides();
    current[ext] = appId;
    window.localStorage?.setItem(DEFAULT_APPS_STORAGE_KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

export function registerAppAssociation(entry: AppAssociationEntry): void {
  const normalized: AppAssociationEntry = {
    ...entry,
    supportedExtensions: entry.supportedExtensions.map((e) => e.toLowerCase()),
    supportedMimeTypes: entry.supportedMimeTypes.map((m) => m.toLowerCase()),
    preferredExtensions: entry.preferredExtensions?.map((e) => e.toLowerCase()),
  };
  const idx = APP_REGISTRY.findIndex((item) => item.appId === normalized.appId);
  if (idx >= 0) {
    APP_REGISTRY[idx] = normalized;
  } else {
    APP_REGISTRY.push(normalized);
  }
}

function mimeMatchesPattern(mime: string, pattern: string): boolean {
  if (!mime || mime === 'application/octet-stream') return false;
  const m = mime.toLowerCase().split(';')[0].trim();
  const p = pattern.toLowerCase();
  if (p.endsWith('/*')) {
    const prefix = p.slice(0, p.length - 1);
    return m.startsWith(prefix);
  }
  return m === p;
}

export function getCompatibleApps(
  file: { name: string; mime?: string; kind?: string },
  installedChecker: (appId: string) => boolean = installedCheckerFn
): CompatibleAppMatch[] {
  if (file.kind === 'folder' || file.kind === 'app') return [];

  const meta = resolveFileMetadata(file.name, file.mime);
  const ext = meta.extension;
  const mime = meta.mime.toLowerCase();
  const overrides = getDefaultOverrides();
  const userDefaultAppId = ext ? overrides[ext] : undefined;

  const matched = APP_REGISTRY.filter((entry) => {
    if (!installedChecker(entry.appId)) return false;
    const extMatch = ext !== '' && entry.supportedExtensions.includes(ext);
    const mimeMatch = entry.supportedMimeTypes.some((pattern) =>
      mimeMatchesPattern(mime, pattern)
    );
    return extMatch || mimeMatch;
  });

  if (matched.length === 0) return [];

  const sorted = [...matched].sort((a, b) => {
    if (userDefaultAppId) {
      if (a.appId === userDefaultAppId && b.appId !== userDefaultAppId) return -1;
      if (b.appId === userDefaultAppId && a.appId !== userDefaultAppId) return 1;
    }
    const aPref = ext && a.preferredExtensions?.includes(ext) ? 0 : 1;
    const bPref = ext && b.preferredExtensions?.includes(ext) ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;
    return a.defaultPriority - b.defaultPriority;
  });

  return sorted.map((entry, index) => ({
    appId: entry.appId,
    displayName: entry.displayName,
    capabilities: entry.capabilities,
    isDefault: index === 0,
  }));
}

export function getDefaultApp(
  file: { name: string; mime?: string; kind?: string },
  installedChecker: (appId: string) => boolean = installedCheckerFn
): CompatibleAppMatch | null {
  const compatible = getCompatibleApps(file, installedChecker);
  return compatible.length > 0 ? compatible[0] : null;
}

export function installFileRegistryBridge(): AppRegistryBridge {
  const bridge: AppRegistryBridge = {
    parseFilename,
    validateFilename,
    getUniqueFilename,
    resolveFileMetadata,
    isTextReadableFile,
    registerMimeExtension,
    registerAppAssociation,
    getCompatibleApps,
    getDefaultApp,
    setDefaultAppForExtension,
    getDefaultOverrides,
    syncInstalledChecker,
  };
  if (typeof window !== 'undefined') {
    window.__MACOS_FILE_REGISTRY__ = bridge;
  }
  return bridge;
}
