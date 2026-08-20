import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  Settings, 
  Moon, 
  Sun, 
  Sunrise, 
  Sunset,
  Flame,
  Lock,
  Info
} from 'lucide-react';
import { format, subDays, addDays, isToday, isBefore, isAfter, startOfDay } from 'date-fns';
import confetti from 'canvas-confetti';
import type { PrayerName, PrayerStatus, DailySalahRecord, AppSettings } from '../types';
import { calculatePrayerTimes, getHijriDate, NAGPUR_COORDINATES } from '../utils/prayerEngine';

interface SalahPageProps {
  salahHistory: Record<string, DailySalahRecord>;
  settings: AppSettings;
  onUpdatePrayerStatus: (dateStr: string, prayer: PrayerName, status: PrayerStatus) => void;
  onUpdateSettings: (newSettings: AppSettings) => void;
}

export const SalahPage: React.FC<SalahPageProps> = ({
  salahHistory,
  settings,
  onUpdatePrayerStatus,
  onUpdateSettings,
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [nowTime, setNowTime] = useState<Date>(new Date());
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const isSelectedToday = isToday(selectedDate);
  const isSelectedFuture = isAfter(startOfDay(selectedDate), startOfDay(nowTime));

  const prayerSchedule = useMemo(() => calculatePrayerTimes(selectedDate, settings), [selectedDate, settings, nowTime]);

  const currentDayRecord = salahHistory[selectedDateStr] || {
    date: selectedDateStr,
    prayers: {
      Fajr: { status: 'none' },
      Dhuhr: { status: 'none' },
      Asr: { status: 'none' },
      Maghrib: { status: 'none' },
      Isha: { status: 'none' },
    },
  };

  const prayersList: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  const prayedTodayCount = prayersList.filter((p) => {
    const st = currentDayRecord.prayers[p]?.status;
    return st === 'prayed' || st === 'late';
  }).length;

  const prayerStreak = useMemo(() => {
    let streak = 0;
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');
    const todayRec = salahHistory[todayStr];
    const isTodayAll5 = todayRec && prayersList.every((p) => {
      const st = todayRec.prayers[p]?.status;
      return st === 'prayed' || st === 'late';
    });
    if (isTodayAll5) streak++;
    for (let i = 1; i <= 365; i++) {
      const dStr = format(subDays(today, i), 'yyyy-MM-dd');
      const rec = salahHistory[dStr];
      if (!rec) break;
      const all5 = prayersList.every((p) => {
        const st = rec.prayers[p]?.status;
        return st === 'prayed' || st === 'late';
      });
      if (all5) streak++;
      else break;
    }
    return streak;
  }, [salahHistory]);

  const handleSetStatus = (prayer: PrayerName, targetStatus: PrayerStatus, isFuturePrayer: boolean, prayerTimeStr: string) => {
    if (isFuturePrayer) {
      showToast(`Cannot log ${prayer} yet. Waqt begins at ${prayerTimeStr}.`);
      return;
    }
    const currentStatus = currentDayRecord.prayers[prayer]?.status || 'none';
    const newStatus = currentStatus === targetStatus ? 'none' : targetStatus;
    if (newStatus === 'prayed') {
      confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
      showToast(`${prayer} marked as Prayed. Alhamdulillah.`);
    }
    onUpdatePrayerStatus(selectedDateStr, prayer, newStatus);
  };

  const getPrayerIcon = (name: PrayerName) => {
    switch (name) {
      case 'Fajr': return <Sunrise size={20} style={{ color: 'var(--text-secondary)' }} />;
      case 'Dhuhr': return <Sun size={20} style={{ color: 'var(--text-secondary)' }} />;
      case 'Asr': return <Sun size={20} style={{ color: 'var(--text-secondary)' }} />;
      case 'Maghrib': return <Sunset size={20} style={{ color: 'var(--text-secondary)' }} />;
      case 'Isha': return <Moon size={20} style={{ color: 'var(--text-secondary)' }} />;
    }
  };

  const nextPrayer = prayerSchedule.nextPrayer;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', position: 'relative' }}>

      {/* Toast */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          zIndex: 60,
          backgroundColor: 'var(--bg-surface-elevated)',
          color: 'var(--text-primary)',
          padding: '0.85rem 1.25rem',
          borderRadius: '14px',
          border: '1px solid var(--border-highlight)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontSize: '0.875rem',
          backdropFilter: 'blur(20px)',
          animation: 'fadeInUp 0.25s ease-out',
        }}>
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="glass-card" style={{ padding: '2rem 2.25rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', top: '-40px', right: '-20px',
          fontSize: '14rem', opacity: 0.03, pointerEvents: 'none', userSelect: 'none',
        }}>🕌</div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '1.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
              <span style={{
                fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.08em', padding: '0.2rem 0.7rem', borderRadius: '999px',
                border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-surface-subtle)',
              }}>
                {NAGPUR_COORDINATES.latitude}° N, {NAGPUR_COORDINATES.longitude}° E — Nagpur, MH
              </span>
            </div>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Islamic Prayer Schedule
            </h1>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              {getHijriDate(selectedDate)} · {settings.calculationMethod} Method · {settings.madhab} Asr
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem', borderRadius: '12px',
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              fontWeight: 800, fontSize: '0.875rem',
            }}>
              <Flame size={16} />
              <span>{prayerStreak} Day Streak</span>
            </div>
            <button onClick={() => setShowSettingsModal(true)} className="btn-secondary" style={{ padding: '0.5rem 0.85rem' }}>
              <Settings size={15} />
              <span>Config</span>
            </button>
          </div>
        </div>

        {/* Next Prayer Hero */}
        {nextPrayer && isSelectedToday && (
          <div style={{
            padding: '1.5rem 1.75rem',
            backgroundColor: 'var(--bg-surface-elevated)',
            borderRadius: '16px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Next Prayer
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                {nextPrayer.name} · {nextPrayer.formattedTime}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.25rem' }}>
                Countdown
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.6rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                {nextPrayer.remainingFormatted}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Date Navigator */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '1rem',
        backgroundColor: 'var(--bg-surface)', padding: '0.75rem 1.5rem',
        borderRadius: '16px', border: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button onClick={() => setSelectedDate(subDays(selectedDate, 1))} className="btn-secondary" style={{ padding: '0.4rem 0.7rem' }}>
            <ChevronLeft size={15} />
          </button>
          <button onClick={() => setSelectedDate(new Date())} className={isSelectedToday ? 'btn-primary' : 'btn-secondary'} style={{ padding: '0.4rem 0.9rem', fontSize: '0.825rem' }}>
            Today
          </button>
          <button onClick={() => setSelectedDate(addDays(selectedDate, 1))} className="btn-secondary" style={{ padding: '0.4rem 0.7rem' }}>
            <ChevronRight size={15} />
          </button>
          <span style={{ fontWeight: 700, fontSize: '1rem', marginLeft: '0.5rem', letterSpacing: '-0.02em' }}>
            {format(selectedDate, 'EEEE, d MMMM yyyy')}
          </span>
        </div>
        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{prayedTodayCount}</strong> / 5 Completed
        </span>
      </div>

      {/* 5 Prayer Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem' }}>
        {prayersList.map((prayer) => {
          const prayerTimeObj = prayerSchedule.prayers.find((p) => p.name === prayer);
          const currentStatus = currentDayRecord.prayers[prayer]?.status || 'none';
          const isNext = prayerSchedule.nextPrayer?.name === prayer && isSelectedToday;
          const prayerDate = prayerTimeObj?.time || new Date();
          const isFuturePrayer = isSelectedFuture || (isSelectedToday && isBefore(nowTime, prayerDate));

          let futureRemainingStr = '';
          if (isSelectedToday && isFuturePrayer) {
            const diffMs = prayerDate.getTime() - nowTime.getTime();
            const h = Math.floor(diffMs / (1000 * 60 * 60));
            const m = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            futureRemainingStr = h > 0 ? `in ${h}h ${m}m` : `in ${m}m`;
          }

          const isPrayed = currentStatus === 'prayed';

          return (
            <div
              key={prayer}
              className="glass-card"
              style={{
                padding: '1.4rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.1rem',
                borderRadius: '18px',
                border: isNext
                  ? '2px solid var(--text-primary)'
                  : isPrayed
                    ? '1px solid var(--border-highlight)'
                    : '1px solid var(--border-subtle)',
                opacity: isFuturePrayer ? 0.7 : 1,
                position: 'relative',
              }}
            >
              {isNext && (
                <div style={{
                  position: 'absolute', top: '-10px', right: '14px',
                  backgroundColor: 'var(--text-primary)', color: 'var(--bg-app)',
                  fontSize: '0.6rem', fontWeight: 800, padding: '0.15rem 0.55rem',
                  borderRadius: '999px', letterSpacing: '0.08em', textTransform: 'uppercase',
                }}>
                  Up Next
                </div>
              )}

              {/* Header */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    {getPrayerIcon(prayer)}
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{prayer}</h3>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'serif' }}>
                        {prayerTimeObj?.arabicName}
                      </span>
                    </div>
                  </div>
                  {isFuturePrayer ? (
                    <span style={{
                      fontSize: '0.7rem', padding: '0.18rem 0.5rem', borderRadius: '999px',
                      backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)', fontWeight: 600,
                      display: 'flex', alignItems: 'center', gap: '0.25rem',
                    }}>
                      <Lock size={10} />
                      {futureRemainingStr || 'Upcoming'}
                    </span>
                  ) : (
                    <span style={{
                      fontSize: '0.7rem', padding: '0.18rem 0.55rem', borderRadius: '999px',
                      fontWeight: 700, textTransform: 'capitalize',
                      backgroundColor: isPrayed ? 'var(--text-primary)' : 'var(--bg-surface-subtle)',
                      color: isPrayed ? 'var(--bg-app)' : 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)',
                    }}>
                      {currentStatus === 'none' ? 'Pending' : currentStatus}
                    </span>
                  )}
                </div>

                <div style={{
                  fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-mono)',
                  letterSpacing: '-0.01em',
                  color: isNext && !isFuturePrayer ? 'var(--text-primary)' : 'var(--text-primary)',
                }}>
                  {prayerTimeObj?.formattedTime || '--:--'}
                </div>
                {isFuturePrayer && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    Waqt starts at {prayerTimeObj?.formattedTime}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                {([
                  { status: 'prayed' as PrayerStatus, label: 'Prayed', icon: <CheckCircle2 size={13} /> },
                  { status: 'late' as PrayerStatus, label: 'Late', icon: <AlertTriangle size={13} /> },
                  { status: 'missed' as PrayerStatus, label: 'Missed', icon: <XCircle size={13} /> },
                  { status: 'qaza' as PrayerStatus, label: 'Qaza', icon: <Sparkles size={13} /> },
                ]).map(({ status, label, icon }) => {
                  const isSelected = currentStatus === status;
                  return (
                    <button
                      key={status}
                      id={`btn-salah-${prayer}-${status}`}
                      onClick={() => handleSetStatus(prayer, status, isFuturePrayer, prayerTimeObj?.formattedTime || '')}
                      disabled={isFuturePrayer}
                      title={isFuturePrayer ? `Waqt begins at ${prayerTimeObj?.formattedTime}` : `Mark as ${label}`}
                      style={{
                        padding: '0.5rem 0.35rem',
                        borderRadius: '9px',
                        border: '1px solid',
                        borderColor: isSelected ? 'var(--text-primary)' : 'var(--border-subtle)',
                        backgroundColor: isSelected ? 'var(--text-primary)' : 'var(--bg-surface-elevated)',
                        color: isSelected ? 'var(--bg-app)' : isFuturePrayer ? 'var(--text-muted)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        cursor: isFuturePrayer ? 'not-allowed' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
                        transition: 'all 0.15s ease',
                        opacity: isFuturePrayer ? 0.4 : 1,
                      }}
                    >
                      {icon}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sunnah & Astronomical Times */}
      <div className="glass-card" style={{ padding: '1.75rem 2rem' }}>
        <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1.1rem' }}>
          Sunnah & Night Portions — Nagpur, MH
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
          {[
            { label: 'Sunrise (Shuruq)', value: prayerSchedule.sunrise ? format(prayerSchedule.sunrise, 'hh:mm a') : '--' },
            { label: 'Islamic Midnight', value: prayerSchedule.middleOfTheNight ? format(prayerSchedule.middleOfTheNight, 'hh:mm a') : '--' },
            { label: 'Tahajjud (Last 3rd)', value: prayerSchedule.lastThirdOfTheNight ? format(prayerSchedule.lastThirdOfTheNight, 'hh:mm a') : '--' },
            { label: 'Qibla Direction', value: '279.4° WNW' },
          ].map(({ label, value }) => (
            <div key={label} style={{
              padding: '1rem 1.2rem',
              backgroundColor: 'var(--bg-surface-elevated)',
              borderRadius: '14px',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>{label}</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 50,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', padding: '1rem',
        }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '480px', padding: '2rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1.25rem', letterSpacing: '-0.02em' }}>
              Prayer Calculation Engine
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Calculation Authority
                </label>
                <select value={settings.calculationMethod} onChange={(e) => onUpdateSettings({ ...settings, calculationMethod: e.target.value as any })} style={{ width: '100%' }}>
                  <option value="Karachi">University of Islamic Sciences, Karachi</option>
                  <option value="MWL">Muslim World League (MWL)</option>
                  <option value="ISNA">Islamic Society of North America (ISNA)</option>
                  <option value="Makkah">Umm al-Qura University, Makkah</option>
                  <option value="Egypt">Egyptian General Authority of Survey</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Asr Juristic Method
                </label>
                <select value={settings.madhab} onChange={(e) => onUpdateSettings({ ...settings, madhab: e.target.value as any })} style={{ width: '100%' }}>
                  <option value="Hanafi">Hanafi (Shadow ratio 2x)</option>
                  <option value="Shafi">Shafi'i / Maliki / Hanbali (Shadow ratio 1x)</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Fixed Location
                </label>
                <input type="text" disabled value="Nagpur, MH (21.1458° N, 79.0882° E, Asia/Kolkata)" style={{ width: '100%', opacity: 0.6 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button onClick={() => setShowSettingsModal(false)} className="btn-primary">
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
