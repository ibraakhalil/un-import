import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Bin directory location
const BIN_DIR = path.join(os.homedir(), '.un-import-bin');
const RETENTION_DAYS = 30;

export interface BinMetadata {
  id: string;
  originalPath: string;
  relativePath: string;
  fileName: string;
  projectPath: string;
  deletedAt: string;
  expiresAt: string;
  size: number;
}

export interface BinItem extends BinMetadata {
  daysRemaining: number;
}

/**
 * Ensure the bin directory exists
 */
async function ensureBinDir(): Promise<void> {
  try {
    await fs.mkdir(BIN_DIR, { recursive: true });
  } catch {
    // Directory might already exist
  }
}

/**
 * Generate a unique ID for a bin item
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Get the metadata file path for a bin item
 */
function getMetadataPath(id: string): string {
  return path.join(BIN_DIR, `${id}.meta.json`);
}

/**
 * Get the content file path for a bin item
 */
function getContentPath(id: string): string {
  return path.join(BIN_DIR, `${id}.content`);
}

/**
 * Move files to bin
 */
export async function moveToBin(
  files: string[],
  projectPath: string
): Promise<{ success: string[]; failed: { path: string; error: string }[] }> {
  await ensureBinDir();

  const success: string[] = [];
  const failed: { path: string; error: string }[] = [];

  for (const filePath of files) {
    try {
      // Read the file content
      const content = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);

      // Generate metadata
      const id = generateId();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000);

      const metadata: BinMetadata = {
        id,
        originalPath: filePath,
        relativePath: path.relative(projectPath, filePath),
        fileName: path.basename(filePath),
        projectPath,
        deletedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        size: stats.size,
      };

      // Save content and metadata to bin
      await fs.writeFile(getContentPath(id), content, 'utf-8');
      await fs.writeFile(getMetadataPath(id), JSON.stringify(metadata, null, 2), 'utf-8');

      // Delete the original file
      await fs.unlink(filePath);

      success.push(filePath);
    } catch (error) {
      failed.push({
        path: filePath,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return { success, failed };
}

/**
 * List all items in the bin
 */
export async function listBinItems(): Promise<BinItem[]> {
  await ensureBinDir();

  const items: BinItem[] = [];
  const now = new Date();

  try {
    const entries = await fs.readdir(BIN_DIR);
    const metaFiles = entries.filter(e => e.endsWith('.meta.json'));

    for (const metaFile of metaFiles) {
      try {
        const metaPath = path.join(BIN_DIR, metaFile);
        const metaContent = await fs.readFile(metaPath, 'utf-8');
        const metadata: BinMetadata = JSON.parse(metaContent);

        const expiresAt = new Date(metadata.expiresAt);
        const daysRemaining = Math.max(
          0,
          Math.ceil((expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
        );

        items.push({
          ...metadata,
          daysRemaining,
        });
      } catch (error) {
        console.error(`Error reading bin metadata ${metaFile}:`, error);
      }
    }
  } catch (error) {
    console.error('Error listing bin items:', error);
  }

  // Sort by deletion time (newest first)
  items.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());

  return items;
}

/**
 * Restore files from bin
 */
export async function restoreFromBin(
  ids: string[]
): Promise<{ success: string[]; failed: { id: string; error: string }[] }> {
  const success: string[] = [];
  const failed: { id: string; error: string }[] = [];

  for (const id of ids) {
    try {
      // Read metadata
      const metaPath = getMetadataPath(id);
      const metaContent = await fs.readFile(metaPath, 'utf-8');
      const metadata: BinMetadata = JSON.parse(metaContent);

      // Read content
      const contentPath = getContentPath(id);
      const content = await fs.readFile(contentPath, 'utf-8');

      // Ensure the original directory exists
      const originalDir = path.dirname(metadata.originalPath);
      await fs.mkdir(originalDir, { recursive: true });

      // Write the file back
      await fs.writeFile(metadata.originalPath, content, 'utf-8');

      // Remove from bin
      await fs.unlink(metaPath);
      await fs.unlink(contentPath);

      success.push(metadata.originalPath);
    } catch (error) {
      failed.push({
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return { success, failed };
}

/**
 * Permanently delete files from bin
 */
export async function permanentlyDelete(
  ids: string[]
): Promise<{ success: string[]; failed: { id: string; error: string }[] }> {
  const success: string[] = [];
  const failed: { id: string; error: string }[] = [];

  for (const id of ids) {
    try {
      const metaPath = getMetadataPath(id);
      const contentPath = getContentPath(id);

      await fs.unlink(metaPath);
      await fs.unlink(contentPath);

      success.push(id);
    } catch (error) {
      failed.push({
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return { success, failed };
}

/**
 * Clean up expired items from bin
 */
export async function cleanupExpiredItems(): Promise<number> {
  const items = await listBinItems();
  const expiredIds = items.filter(item => item.daysRemaining === 0).map(item => item.id);

  if (expiredIds.length > 0) {
    const result = await permanentlyDelete(expiredIds);
    return result.success.length;
  }

  return 0;
}

/**
 * Get bin statistics
 */
export async function getBinStats(): Promise<{
  totalItems: number;
  totalSize: number;
  oldestItem: string | null;
  newestItem: string | null;
}> {
  const items = await listBinItems();

  return {
    totalItems: items.length,
    totalSize: items.reduce((sum, item) => sum + item.size, 0),
    oldestItem: items.length > 0 ? items[items.length - 1].deletedAt : null,
    newestItem: items.length > 0 ? items[0].deletedAt : null,
  };
}
