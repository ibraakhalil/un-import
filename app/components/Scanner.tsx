'use client';

import { useState } from 'react';

interface ScannerProps {
  onScanComplete: (result: ScanResult) => void;
  onProjectPathChange: (path: string) => void;
  isScanning: boolean;
  setIsScanning: (value: boolean) => void;
}

interface FileInfo {
  path: string;
  relativePath: string;
  name: string;
  extension: string;
  size: number;
}

interface ScanResult {
  totalFiles: number;
  unusedFiles: FileInfo[];
  usedFiles: FileInfo[];
  scanTime: number;
}

export default function Scanner({
  onScanComplete,
  onProjectPathChange,
  isScanning,
  setIsScanning
}: ScannerProps) {
  const [projectPath, setProjectPath] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleScan = async () => {
    if (!projectPath.trim()) {
      setError('Please enter a project path');
      return;
    }

    setError(null);
    setIsScanning(true);

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectPath: projectPath.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to scan project');
      }

      onProjectPathChange(projectPath.trim());
      onScanComplete(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="scanner-container">
      <div className="input-group">
        <div className="input-wrapper">
          <svg
            className="input-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <input
            type="text"
            value={projectPath}
            onChange={(e) => setProjectPath(e.target.value)}
            placeholder="Enter project path (e.g., C:\Projects\my-app)"
            className="path-input"
            onKeyDown={(e) => e.key === 'Enter' && handleScan()}
          />
        </div>
        <button
          onClick={handleScan}
          disabled={isScanning}
          className="scan-button"
        >
          {isScanning ? (
            <>
              <span className="spinner" />
              Scanning...
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="button-icon"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              Scan Project
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="error-message">
          <svg viewBox="0 0 24 24" fill="currentColor" className="error-icon">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          {error}
        </div>
      )}

      <div className="tips">
        <h3>Tips:</h3>
        <ul>
          <li>Enter the full path to your React/Next.js project</li>
          <li>The scanner will analyze all .ts, .tsx, .js, .jsx files</li>
          <li>Entry points (page.tsx, layout.tsx, etc.) are never marked as unused</li>
        </ul>
      </div>
    </div>
  );
}
