import { promises as fs } from 'fs';
import path from 'path';

export interface FileInfo {
  path: string;
  relativePath: string;
  name: string;
  extension: string;
  size: number;
}

export interface ScanResult {
  totalFiles: number;
  unusedFiles: FileInfo[];
  usedFiles: FileInfo[];
  scanTime: number;
}

// File extensions to scan
const SOURCE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'];

// Directories to skip
const SKIP_DIRS = [
  'node_modules',
  '.next',
  '.git',
  'dist',
  'build',
  '.cache',
  'coverage',
  '__tests__',
  '__mocks__',
];

// Files to always consider as entry points (never mark as unused)
const ENTRY_PATTERNS = [
  /^page\.(tsx|ts|jsx|js)$/,
  /^layout\.(tsx|ts|jsx|js)$/,
  /^loading\.(tsx|ts|jsx|js)$/,
  /^error\.(tsx|ts|jsx|js)$/,
  /^not-found\.(tsx|ts|jsx|js)$/,
  /^route\.(tsx|ts|jsx|js)$/,
  /^middleware\.(tsx|ts|jsx|js)$/,
  /^instrumentation\.(tsx|ts|jsx|js)$/,
  /^global-error\.(tsx|ts|jsx|js)$/,
  /\.config\.(tsx|ts|jsx|js|mjs|cjs)$/,
  /^index\.(tsx|ts|jsx|js)$/, // barrel exports
];

/**
 * Check if a file is an entry point (should never be marked as unused)
 */
function isEntryPoint(fileName: string): boolean {
  return ENTRY_PATTERNS.some(pattern => pattern.test(fileName));
}

/**
 * Recursively get all source files in a directory
 */
async function getAllSourceFiles(
  dir: string,
  baseDir: string
): Promise<FileInfo[]> {
  const files: FileInfo[] = [];

  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (!SKIP_DIRS.includes(entry.name)) {
          const subFiles = await getAllSourceFiles(fullPath, baseDir);
          files.push(...subFiles);
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SOURCE_EXTENSIONS.includes(ext)) {
          const stats = await fs.stat(fullPath);
          files.push({
            path: fullPath,
            relativePath: path.relative(baseDir, fullPath),
            name: entry.name,
            extension: ext,
            size: stats.size,
          });
        }
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error);
  }

  return files;
}

/**
 * Extract imports from file content
 */
function extractImports(content: string, filePath: string): string[] {
  const imports: string[] = [];
  const fileDir = path.dirname(filePath);

  // ES6 imports: import X from './path' or import './path'
  const es6ImportRegex = /import\s+(?:[\w\s{},*]+\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = es6ImportRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  // Dynamic imports: import('./path') or import("./path")
  const dynamicImportRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicImportRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  // CommonJS require: require('./path')
  const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = requireRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  // Filter to only relative imports and resolve paths
  return imports
    .filter(imp => imp.startsWith('.') || imp.startsWith('/'))
    .map(imp => {
      // Resolve the import path relative to the file
      let resolved = path.resolve(fileDir, imp);

      // Normalize path separators
      resolved = resolved.replace(/\\/g, '/');

      return resolved;
    });
}

/**
 * Try to resolve an import path to an actual file
 */
async function resolveImportPath(
  importPath: string
): Promise<string | null> {
  // Normalize the path
  importPath = importPath.replace(/\\/g, '/');

  // Try exact match first
  for (const ext of ['', ...SOURCE_EXTENSIONS]) {
    const tryPath = importPath + ext;
    try {
      await fs.access(tryPath);
      return tryPath;
    } catch {
      // File doesn't exist, try next
    }
  }

  // Try index files
  for (const ext of SOURCE_EXTENSIONS) {
    const tryPath = path.join(importPath, `index${ext}`);
    try {
      await fs.access(tryPath);
      return tryPath;
    } catch {
      // File doesn't exist, try next
    }
  }

  return null;
}

/**
 * Scan a project and find unused files
 */
export async function scanProject(projectPath: string): Promise<ScanResult> {
  const startTime = Date.now();

  // Normalize path
  projectPath = path.resolve(projectPath);

  // Get all source files
  const allFiles = await getAllSourceFiles(projectPath, projectPath);

  // Track which files are imported
  const importedFiles = new Set<string>();

  // Parse each file and extract imports
  for (const file of allFiles) {
    try {
      const content = await fs.readFile(file.path, 'utf-8');
      const imports = extractImports(content, file.path);

      for (const imp of imports) {
        const resolved = await resolveImportPath(imp);
        if (resolved) {
          importedFiles.add(resolved.replace(/\\/g, '/').toLowerCase());
        }
      }
    } catch (error) {
      console.error(`Error parsing file ${file.path}:`, error);
    }
  }

  // Find unused files (not imported and not entry points)
  const unusedFiles: FileInfo[] = [];
  const usedFiles: FileInfo[] = [];

  for (const file of allFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/').toLowerCase();
    const isImported = importedFiles.has(normalizedPath);
    const isEntry = isEntryPoint(file.name);

    if (!isImported && !isEntry) {
      unusedFiles.push(file);
    } else {
      usedFiles.push(file);
    }
  }

  return {
    totalFiles: allFiles.length,
    unusedFiles,
    usedFiles,
    scanTime: Date.now() - startTime,
  };
}

/**
 * Validate that a path is a valid project directory
 */
export async function validateProjectPath(projectPath: string): Promise<{
  valid: boolean;
  error?: string;
}> {
  try {
    const stats = await fs.stat(projectPath);
    if (!stats.isDirectory()) {
      return { valid: false, error: 'Path is not a directory' };
    }

    // Check if it looks like a JS/TS project
    const entries = await fs.readdir(projectPath);
    const hasPackageJson = entries.includes('package.json');
    const hasSrcOrApp = entries.includes('src') || entries.includes('app');

    if (!hasPackageJson && !hasSrcOrApp) {
      return {
        valid: false,
        error: 'Directory does not appear to be a JavaScript/TypeScript project'
      };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: 'Directory does not exist or is not accessible' };
  }
}
