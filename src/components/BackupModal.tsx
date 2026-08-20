import React, { useRef, useState } from 'react';
import { DownloadCloud, UploadCloud, RefreshCw, Trash2, X, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { AppData } from '../types';
import { exportAppDataToJson, importAppDataFromJson, resetToSampleData, clearAllData } from '../utils/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  appData: AppData;
  onDataUpdated: (newData: AppData) => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  appData,
  onDataUpdated,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    exportAppDataToJson(appData);
    setStatusMessage({ type: 'success', text: 'Backup JSON downloaded successfully!' });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const imported = importAppDataFromJson(text);
        onDataUpdated(imported);
        setStatusMessage({ type: 'success', text: 'Backup data successfully restored!' });
        setTimeout(() => setStatusMessage(null), 4000);
      } catch (err: any) {
        setStatusMessage({ type: 'error', text: err.message || 'Failed to parse backup JSON.' });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleResetSample = () => {
    if (window.confirm('Reset with rich sample productivity & Salah history data? This will overwrite current entries.')) {
      const fresh = resetToSampleData();
      onDataUpdated(fresh);
      setStatusMessage({ type: 'success', text: 'Sample demo data loaded!' });
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all tasks, prayer history, and time logs? This cannot be undone.')) {
      const cleared = clearAllData();
      onDataUpdated(cleared);
      setStatusMessage({ type: 'success', text: 'All data cleared.' });
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.65)',
      backdropFilter: 'blur(6px)',
      padding: '1rem',
    }}>
      <div className="glass-card animate-fade-in" style={{
        width: '100%',
        maxWidth: '560px',
        padding: '1.75rem',
        position: 'relative',
      }}>
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{
            padding: '0.6rem',
            borderRadius: '10px',
            backgroundColor: 'var(--accent-blue-glow)',
            color: 'var(--accent-blue)',
          }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Local Data & Backup</h3>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              100% stored on your device. Zero servers, zero telemetry.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem',
            backgroundColor: statusMessage.type === 'success' ? 'var(--accent-emerald-glow)' : 'rgba(239, 68, 68, 0.15)',
            color: statusMessage.type === 'success' ? 'var(--accent-emerald)' : '#EF4444',
            border: `1px solid ${statusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}>
            {statusMessage.type === 'success' ? <Check size={18} /> : <AlertTriangle size={18} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Export card */}
          <div style={{
            padding: '1rem',
            backgroundColor: 'var(--bg-surface-elevated)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Export Backup JSON</div>
              <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                Download all your tasks, prayer records & logs
              </div>
            </div>
            <button id="btn-export-backup" onClick={handleExport} className="btn-primary" style={{ padding: '0.5rem 1rem' }}>
              <DownloadCloud size={16} />
              <span>Export</span>
            </button>
          </div>

          {/* Import card */}
          <div style={{
            padding: '1rem',
            backgroundColor: 'var(--bg-surface-elevated)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Import Backup JSON</div>
              <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                Restore data from an existing JSON backup file
              </div>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button
              id="btn-import-backup"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary"
              style={{ padding: '0.5rem 1rem' }}
            >
              <UploadCloud size={16} />
              <span>Import</span>
            </button>
          </div>

          {/* Preset Demo data & Reset */}
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            marginTop: '0.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
          }}>
            <button
              onClick={handleResetSample}
              className="btn-secondary"
              style={{ flex: 1, fontSize: '0.8rem', padding: '0.5rem' }}
              title="Load full 30-day realistic sample tasks, Salah records, and focus logs"
            >
              <RefreshCw size={14} />
              <span>Load Sample History</span>
            </button>

            <button
              onClick={handleClear}
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#EF4444',
                padding: '0.5rem 0.85rem',
                borderRadius: '10px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Trash2 size={14} />
              <span>Clear All</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
