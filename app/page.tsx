'use client';

import { useState } from 'react';
import Scanner from './components/Scanner';
import FileList from './components/FileList';
import BinView from './components/BinView';
import ConfirmModal from './components/ConfirmModal';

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

type TabType = 'scanner' | 'bin';

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('scanner');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [projectPath, setProjectPath] = useState<string>('');
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [isScanning, setIsScanning] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [binRefreshTrigger, setBinRefreshTrigger] = useState(0);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleScanComplete = (result: ScanResult) => {
    setScanResult(result);
    setSelectedFiles(new Set());
    setMessage(null);
  };

  const handleMoveToBin = async () => {
    if (selectedFiles.size === 0) return;
    setShowConfirm(true);
  };

  const confirmMoveToBin = async () => {
    setShowConfirm(false);
    setIsMoving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: Array.from(selectedFiles),
          projectPath,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to move files to bin');
      }

      const successCount = data.data.success.length;
      const failedCount = data.data.failed.length;

      if (failedCount > 0) {
        setMessage({
          type: 'error',
          text: `Moved ${successCount} file(s), but ${failedCount} failed`,
        });
      } else {
        setMessage({
          type: 'success',
          text: `Successfully moved ${successCount} file(s) to bin`,
        });
      }

      // Update the scan results to remove moved files
      if (scanResult) {
        const movedPaths = new Set(data.data.success);
        setScanResult({
          ...scanResult,
          unusedFiles: scanResult.unusedFiles.filter(f => !movedPaths.has(f.path)),
        });
      }

      setSelectedFiles(new Set());
      setBinRefreshTrigger(prev => prev + 1);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to move files',
      });
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="logo-icon">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          <h1>Un-Import</h1>
        </div>
        <p className="tagline">Find and safely remove unused files in your React/Next.js projects</p>
      </header>

      <nav className="tab-nav">
        <button
          className={`tab-button ${activeTab === 'scanner' ? 'active' : ''}`}
          onClick={() => setActiveTab('scanner')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="tab-icon">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          Scanner
        </button>
        <button
          className={`tab-button ${activeTab === 'bin' ? 'active' : ''}`}
          onClick={() => setActiveTab('bin')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="tab-icon">
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Bin
        </button>
      </nav>

      {message && (
        <div className={`message ${message.type}`}>
          {message.type === 'success' ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="message-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="message-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
          )}
          {message.text}
          <button className="message-close" onClick={() => setMessage(null)}>×</button>
        </div>
      )}

      <div className="tab-content">
        {activeTab === 'scanner' && (
          <div className="scanner-tab">
            <Scanner
              onScanComplete={handleScanComplete}
              onProjectPathChange={setProjectPath}
              isScanning={isScanning}
              setIsScanning={setIsScanning}
            />

            {scanResult && (
              <div className="results-section">
                <div className="results-stats">
                  <div className="stat-card">
                    <span className="stat-number">{scanResult.totalFiles}</span>
                    <span className="stat-label">Total Files</span>
                  </div>
                  <div className="stat-card warning">
                    <span className="stat-number">{scanResult.unusedFiles.length}</span>
                    <span className="stat-label">Unused Files</span>
                  </div>
                  <div className="stat-card success">
                    <span className="stat-number">{scanResult.usedFiles.length}</span>
                    <span className="stat-label">Used Files</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-number">{scanResult.scanTime}ms</span>
                    <span className="stat-label">Scan Time</span>
                  </div>
                </div>

                <FileList
                  files={scanResult.unusedFiles}
                  selectedFiles={selectedFiles}
                  onSelectionChange={setSelectedFiles}
                  onMoveToBin={handleMoveToBin}
                  isMoving={isMoving}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'bin' && (
          <BinView refreshTrigger={binRefreshTrigger} />
        )}
      </div>

      <ConfirmModal
        isOpen={showConfirm}
        title="Move to Bin"
        message={`Are you sure you want to move ${selectedFiles.size} file(s) to the bin? You can restore them within 30 days.`}
        confirmText="Move to Bin"
        onConfirm={confirmMoveToBin}
        onCancel={() => setShowConfirm(false)}
        variant="warning"
      />

      <footer className="app-footer">
        <p>Files in bin are kept for 30 days before permanent deletion</p>
      </footer>
    </main>
  );
}
