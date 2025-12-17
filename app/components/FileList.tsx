'use client';

interface FileInfo {
  path: string;
  relativePath: string;
  name: string;
  extension: string;
  size: number;
}

interface FileListProps {
  files: FileInfo[];
  selectedFiles: Set<string>;
  onSelectionChange: (files: Set<string>) => void;
  onMoveToBin: () => void;
  isMoving: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(extension: string): string {
  switch (extension) {
    case '.tsx':
    case '.jsx':
      return '⚛️';
    case '.ts':
      return '📘';
    case '.js':
      return '📒';
    default:
      return '📄';
  }
}

export default function FileList({
  files,
  selectedFiles,
  onSelectionChange,
  onMoveToBin,
  isMoving
}: FileListProps) {
  const allSelected = files.length > 0 && selectedFiles.size === files.length;

  const toggleAll = () => {
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(files.map(f => f.path)));
    }
  };

  const toggleFile = (path: string) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(path)) {
      newSelection.delete(path);
    } else {
      newSelection.add(path);
    }
    onSelectionChange(newSelection);
  };

  if (files.length === 0) {
    return (
      <div className="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="empty-icon">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3>No Unused Files Found!</h3>
        <p>Great job! All your files are being used in the project.</p>
      </div>
    );
  }

  return (
    <div className="file-list-container">
      <div className="list-header">
        <div className="select-all">
          <label className="checkbox-wrapper">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
            />
            <span className="checkmark" />
            <span>Select All ({files.length} files)</span>
          </label>
        </div>

        <button
          className="move-to-bin-button"
          onClick={onMoveToBin}
          disabled={selectedFiles.size === 0 || isMoving}
        >
          {isMoving ? (
            <>
              <span className="spinner" />
              Moving...
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="button-icon">
                <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Move to Bin ({selectedFiles.size})
            </>
          )}
        </button>
      </div>

      <div className="file-list">
        {files.map((file) => (
          <div
            key={file.path}
            className={`file-item ${selectedFiles.has(file.path) ? 'selected' : ''}`}
            onClick={() => toggleFile(file.path)}
          >
            <label className="checkbox-wrapper">
              <input
                type="checkbox"
                checked={selectedFiles.has(file.path)}
                onChange={() => toggleFile(file.path)}
                onClick={(e) => e.stopPropagation()}
              />
              <span className="checkmark" />
            </label>

            <span className="file-icon">{getFileIcon(file.extension)}</span>

            <div className="file-info">
              <span className="file-name">{file.name}</span>
              <span className="file-path">{file.relativePath}</span>
            </div>

            <span className="file-size">{formatSize(file.size)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
