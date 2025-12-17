'use client';

import { useState, useEffect } from 'react';

interface BinItem {
  id: string;
  originalPath: string;
  relativePath: string;
  fileName: string;
  projectPath: string;
  deletedAt: string;
  expiresAt: string;
  size: number;
  daysRemaining: number;
}

interface BinStats {
  totalItems: number;
  totalSize: number;
  oldestItem: string | null;
  newestItem: string | null;
}

interface BinViewProps {
  refreshTrigger: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BinView({ refreshTrigger }: BinViewProps) {
  const [items, setItems] = useState<BinItem[]>([]);
  const [stats, setStats] = useState<BinStats | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchBinItems = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/bin');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load bin');
      }

      setItems(data.data.items);
      setStats(data.data.stats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bin');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBinItems();
  }, [refreshTrigger]);

  const toggleItem = (id: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedItems(newSelection);
  };

  const toggleAll = () => {
    if (selectedItems.size === items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(items.map(i => i.id)));
    }
  };

  const handleRestore = async () => {
    if (selectedItems.size === 0) return;

    setIsRestoring(true);
    setMessage(null);

    try {
      const response = await fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedItems) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to restore files');
      }

      setMessage(`Restored ${data.data.success.length} file(s) successfully!`);
      setSelectedItems(new Set());
      fetchBinItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore files');
    } finally {
      setIsRestoring(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (selectedItems.size === 0) return;

    if (!confirm(`Are you sure you want to permanently delete ${selectedItems.size} file(s)? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/bin', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedItems) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete files');
      }

      setMessage(`Permanently deleted ${data.data.success.length} file(s)`);
      setSelectedItems(new Set());
      fetchBinItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete files');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-state">
        <span className="spinner large" />
        <p>Loading bin...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        <svg viewBox="0 0 24 24" fill="currentColor" className="error-icon">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
        </svg>
        {error}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="empty-icon">
          <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
        <h3>Bin is Empty</h3>
        <p>No deleted files in the bin. Files will appear here when you move them from the scanner.</p>
      </div>
    );
  }

  return (
    <div className="bin-container">
      {message && (
        <div className="success-message">
          <svg viewBox="0 0 24 24" fill="currentColor" className="success-icon">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
          {message}
        </div>
      )}

      {stats && (
        <div className="bin-stats">
          <div className="stat">
            <span className="stat-value">{stats.totalItems}</span>
            <span className="stat-label">Files in Bin</span>
          </div>
          <div className="stat">
            <span className="stat-value">{formatSize(stats.totalSize)}</span>
            <span className="stat-label">Total Size</span>
          </div>
        </div>
      )}

      <div className="list-header">
        <div className="select-all">
          <label className="checkbox-wrapper">
            <input
              type="checkbox"
              checked={items.length > 0 && selectedItems.size === items.length}
              onChange={toggleAll}
            />
            <span className="checkmark" />
            <span>Select All</span>
          </label>
        </div>

        <div className="action-buttons">
          <button
            className="restore-button"
            onClick={handleRestore}
            disabled={selectedItems.size === 0 || isRestoring}
          >
            {isRestoring ? (
              <>
                <span className="spinner" />
                Restoring...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="button-icon">
                  <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Restore ({selectedItems.size})
              </>
            )}
          </button>

          <button
            className="delete-button"
            onClick={handlePermanentDelete}
            disabled={selectedItems.size === 0 || isDeleting}
          >
            {isDeleting ? (
              <>
                <span className="spinner" />
                Deleting...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="button-icon">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
                Delete Forever ({selectedItems.size})
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bin-list">
        {items.map((item) => (
          <div
            key={item.id}
            className={`bin-item ${selectedItems.has(item.id) ? 'selected' : ''}`}
            onClick={() => toggleItem(item.id)}
          >
            <label className="checkbox-wrapper">
              <input
                type="checkbox"
                checked={selectedItems.has(item.id)}
                onChange={() => toggleItem(item.id)}
                onClick={(e) => e.stopPropagation()}
              />
              <span className="checkmark" />
            </label>

            <div className="bin-item-info">
              <div className="bin-item-header">
                <span className="file-name">{item.fileName}</span>
                <span className={`days-badge ${item.daysRemaining <= 7 ? 'warning' : ''}`}>
                  {item.daysRemaining} days left
                </span>
              </div>
              <span className="file-path">{item.originalPath}</span>
              <div className="bin-item-meta">
                <span>Deleted: {formatDate(item.deletedAt)}</span>
                <span>•</span>
                <span>{formatSize(item.size)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
