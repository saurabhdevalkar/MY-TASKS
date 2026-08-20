import React, { useState, useEffect } from 'react';
import { Timer, Play, Pause, Square, Plus, X } from 'lucide-react';
import type { ActivityCategory, TimeLog } from '../types';
import { format } from 'date-fns';

interface TimeLoggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveLog: (log: Omit<TimeLog, 'id' | 'timestamp'>) => void;
}

export const TimeLoggerModal: React.FC<TimeLoggerModalProps> = ({
  isOpen,
  onClose,
  onSaveLog,
}) => {
  const [tab, setTab] = useState<'stopwatch' | 'manual'>('stopwatch');
  const [category, setCategory] = useState<ActivityCategory>('Coding');
  const [activityName, setActivityName] = useState('');
  const [manualMinutes, setManualMinutes] = useState(45);
  const [notes, setNotes] = useState('');

  // Stopwatch state
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setStopwatchSeconds((prev) => prev + 1);
      }, 1000);
    } else if (!isRunning && stopwatchSeconds !== 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRunning, stopwatchSeconds]);

  if (!isOpen) return null;

  const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSaveStopwatch = () => {
    const mins = Math.max(1, Math.round(stopwatchSeconds / 60));
    onSaveLog({
      activityName: activityName.trim() || `${category} Session`,
      category,
      durationMinutes: mins,
      date: format(new Date(), 'yyyy-MM-dd'),
      notes: notes.trim() || undefined,
    });
    setStopwatchSeconds(0);
    setIsRunning(false);
    setActivityName('');
    onClose();
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveLog({
      activityName: activityName.trim() || `${category} Session`,
      category,
      durationMinutes: Number(manualMinutes) || 30,
      date: format(new Date(), 'yyyy-MM-dd'),
      notes: notes.trim() || undefined,
    });
    setActivityName('');
    setNotes('');
    onClose();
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
        maxWidth: '480px',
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
          <div style={{
            padding: '0.5rem',
            borderRadius: '10px',
            backgroundColor: 'var(--accent-blue-glow)',
            color: 'var(--accent-blue)',
          }}>
            <Timer size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Log Focus & Habit Time</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Track Study, Coding, Workout & deep work sessions
            </p>
          </div>
        </div>

        {/* Tab switch: Stopwatch vs Manual */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          backgroundColor: 'var(--bg-surface-elevated)',
          padding: '0.25rem',
          borderRadius: '10px',
          marginBottom: '1.25rem',
        }}>
          <button
            onClick={() => setTab('stopwatch')}
            style={{
              flex: 1,
              padding: '0.45rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: tab === 'stopwatch' ? 'var(--accent-blue)' : 'transparent',
              color: tab === 'stopwatch' ? '#FFFFFF' : 'var(--text-secondary)',
              fontWeight: 600,
              fontSize: '0.825rem',
              cursor: 'pointer',
            }}
          >
            Live Stopwatch
          </button>
          <button
            onClick={() => setTab('manual')}
            style={{
              flex: 1,
              padding: '0.45rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: tab === 'manual' ? 'var(--accent-blue)' : 'transparent',
              color: tab === 'manual' ? '#FFFFFF' : 'var(--text-secondary)',
              fontWeight: 600,
              fontSize: '0.825rem',
              cursor: 'pointer',
            }}
          >
            Manual Entry
          </button>
        </div>

        {/* Form fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Category
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {(['Coding', 'Study', 'Workout', 'Reading', 'Work', 'Spiritual'] as ActivityCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    border: '1px solid',
                    borderColor: category === cat ? 'var(--accent-blue)' : 'var(--border-subtle)',
                    backgroundColor: category === cat ? 'var(--accent-blue-glow)' : 'var(--bg-surface-elevated)',
                    color: category === cat ? 'var(--accent-blue)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Activity Title / Focus Area
            </label>
            <input
              type="text"
              placeholder="e.g. Next.js Architecture, Graph Algorithms, Push Day"
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          {tab === 'stopwatch' ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '1.5rem',
              backgroundColor: 'var(--bg-surface-elevated)',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle)',
              marginTop: '0.5rem',
            }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '2.5rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                color: isRunning ? 'var(--accent-emerald)' : 'var(--text-primary)',
                marginBottom: '1.25rem',
              }}>
                {formatTimer(stopwatchSeconds)}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {!isRunning ? (
                  <button
                    onClick={() => setIsRunning(true)}
                    className="btn-primary"
                    style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
                  >
                    <Play size={16} />
                    <span>{stopwatchSeconds > 0 ? 'Resume' : 'Start Focus'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsRunning(false)}
                    className="btn-secondary"
                    style={{ borderColor: 'var(--accent-amber)', color: 'var(--accent-amber)' }}
                  >
                    <Pause size={16} />
                    <span>Pause</span>
                  </button>
                )}

                {stopwatchSeconds > 0 && (
                  <button
                    onClick={handleSaveStopwatch}
                    className="btn-primary"
                  >
                    <Square size={16} />
                    <span>Save Log ({Math.max(1, Math.round(stopwatchSeconds / 60))}m)</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveManual} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Duration (Minutes)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(Math.max(1, parseInt(e.target.value) || 0))}
                    style={{ width: '120px' }}
                  />
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {[15, 30, 45, 60, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setManualMinutes(m)}
                        className="btn-secondary"
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                      >
                        +{m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Notes (Optional)
                </label>
                <textarea
                  placeholder="Key takeaways or summary..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  style={{ width: '100%', resize: 'none' }}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                <Plus size={16} />
                <span>Save Time Log</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
