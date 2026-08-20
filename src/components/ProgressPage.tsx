import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, Clock, Compass, Flame, BookOpen,
  Code2, Dumbbell, ArrowUpRight, Activity, Layers, CalendarDays, TrendingUp
} from 'lucide-react';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import type { ScriptableContext } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { format, subDays, parseISO, isWithinInterval, startOfDay, endOfDay, eachDayOfInterval } from 'date-fns';
import type { AppData, DateRangePreset, PrayerName, TaskCategory, ActivityCategory } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

interface ProgressPageProps {
  appData: AppData;
  theme: 'dark' | 'light';
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ appData, theme }) => {
  const [datePreset, setDatePreset] = useState<DateRangePreset>('30d');
  const [customStartDate, setCustomStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customEndDate, setCustomEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const isDark = theme === 'dark';

  // ── Monochrome Chart Tokens ──────────────────────────────────────────────
  const gridColor   = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const textColor   = isDark ? '#6E6E73' : '#8E8E93';
  const lineColor   = isDark ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.85)';
  const lineColorDim = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.25)';
  const barSolid    = isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)';
  const barMid      = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)';
  const barFaint    = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)';
  const tooltipBg   = isDark ? 'rgba(10,10,10,0.95)' : 'rgba(255,255,255,0.98)';
  const tooltipText = isDark ? '#FFFFFF' : '#000000';

  const dateInterval = useMemo(() => {
    const today = new Date();
    let start: Date, end: Date = today;
    switch (datePreset) {
      case '7d': start = subDays(today, 6); break;
      case '30d': start = subDays(today, 29); break;
      case '90d': start = subDays(today, 89); break;
      case 'year': start = subDays(today, 364); break;
      case 'all': start = subDays(today, 180); break;
      case 'custom':
        start = customStartDate ? parseISO(customStartDate) : subDays(today, 30);
        end = customEndDate ? parseISO(customEndDate) : today;
        break;
      default: start = subDays(today, 29);
    }
    return { start: startOfDay(start), end: endOfDay(end) };
  }, [datePreset, customStartDate, customEndDate]);

  const daysInRange = useMemo(() => {
    try { return eachDayOfInterval(dateInterval); } catch { return [new Date()]; }
  }, [dateInterval]);

  const daysLabels = useMemo(() =>
    daysInRange.map((d) => format(d, daysInRange.length > 40 ? 'd MMM' : 'EEE d')),
  [daysInRange]);

  const filteredTasks = useMemo(() =>
    appData.tasks.filter((t) => {
      try { return isWithinInterval(parseISO(t.dueDate), dateInterval); } catch { return false; }
    }), [appData.tasks, dateInterval]);

  const completedTasks = filteredTasks.filter((t) => t.completed);
  const pendingTasks   = filteredTasks.filter((t) => !t.completed);
  const overdueTasks   = filteredTasks.filter((t) => !t.completed && parseISO(t.dueDate) < startOfDay(new Date()));
  const overallTaskRate = filteredTasks.length > 0 ? Math.round((completedTasks.length / filteredTasks.length) * 100) : 0;

  const prayersList: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const totalPossible = daysInRange.length * 5;
  let totalPrayed = 0, totalLate = 0, totalMissed = 0;

  const pCounts: Record<PrayerName, { prayed: number; late: number; missed: number }> = {
    Fajr: { prayed: 0, late: 0, missed: 0 },
    Dhuhr: { prayed: 0, late: 0, missed: 0 },
    Asr: { prayed: 0, late: 0, missed: 0 },
    Maghrib: { prayed: 0, late: 0, missed: 0 },
    Isha: { prayed: 0, late: 0, missed: 0 },
  };

  daysInRange.forEach((d) => {
    const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')];
    if (rec) {
      prayersList.forEach((p) => {
        const st = rec.prayers[p]?.status;
        if (st === 'prayed') { totalPrayed++; pCounts[p].prayed++; }
        else if (st === 'late') { totalLate++; pCounts[p].late++; }
        else if (st === 'missed') { totalMissed++; pCounts[p].missed++; }
      });
    }
  });

  const totalPrayedOverall = totalPrayed + totalLate;
  const salahRate = totalPossible > 0 ? Math.round((totalPrayedOverall / totalPossible) * 100) : 0;

  const filteredTimeLogs = useMemo(() =>
    appData.timeLogs.filter((log) => {
      try { return isWithinInterval(parseISO(log.date), dateInterval); } catch { return false; }
    }), [appData.timeLogs, dateInterval]);

  const totalHours = (filteredTimeLogs.reduce((a, b) => a + b.durationMinutes, 0) / 60).toFixed(1);
  const codingH = (filteredTimeLogs.filter((l) => l.category === 'Coding').reduce((a, b) => a + b.durationMinutes, 0) / 60).toFixed(1);
  const studyH  = (filteredTimeLogs.filter((l) => l.category === 'Study').reduce((a, b) => a + b.durationMinutes, 0) / 60).toFixed(1);
  const workoutH = (filteredTimeLogs.filter((l) => l.category === 'Workout').reduce((a, b) => a + b.durationMinutes, 0) / 60).toFixed(1);

  // ── Shared Chart Config ──────────────────────────────────────────────────
  const commonOptions = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index' as const, intersect: false },
    plugins: {
      legend: {
        position: 'top' as const, align: 'end' as const,
        labels: { color: textColor, font: { family: 'Plus Jakarta Sans', weight: 600, size: 12 }, usePointStyle: true, pointStyle: 'circle', padding: 16, boxWidth: 8, boxHeight: 8 },
      },
      tooltip: {
        backgroundColor: tooltipBg, titleColor: tooltipText, bodyColor: isDark ? '#A1A1A6' : '#6E6E73',
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', borderWidth: 1,
        padding: 14, cornerRadius: 12, boxPadding: 6, usePointStyle: true,
        titleFont: { family: 'Plus Jakarta Sans', weight: 700, size: 13 },
        bodyFont: { family: 'Plus Jakarta Sans', weight: 500, size: 12 },
      },
    },
    scales: {
      x: { grid: { color: gridColor, drawTicks: false }, ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 8 }, border: { color: 'transparent' } },
      y: { grid: { color: gridColor, drawTicks: false }, ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 8, precision: 0 }, border: { color: 'transparent' } },
    },
  };

  // ── Chart Datasets ───────────────────────────────────────────────────────
  const taskVelocityData = useMemo(() => ({
    labels: daysLabels,
    datasets: [
      {
        label: 'Completed',
        data: daysInRange.map((day) => {
          const d = format(day, 'yyyy-MM-dd');
          return appData.tasks.filter((t) => t.completed && (t.completedAt?.startsWith(d) || t.dueDate === d)).length;
        }),
        borderColor: lineColor,
        backgroundColor: (ctx: ScriptableContext<'line'>) => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
          g.addColorStop(0, isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          return g;
        },
        fill: true, cubicInterpolationMode: 'monotone' as const, borderWidth: 2.5,
        pointBackgroundColor: lineColor, pointBorderColor: isDark ? '#000' : '#fff', pointBorderWidth: 2,
        pointRadius: daysInRange.length > 40 ? 0 : 3, pointHoverRadius: 6,
      },
      {
        label: 'Assigned',
        data: daysInRange.map((day) => appData.tasks.filter((t) => t.dueDate === format(day, 'yyyy-MM-dd')).length),
        borderColor: lineColorDim, backgroundColor: 'transparent',
        borderDash: [5, 5], cubicInterpolationMode: 'monotone' as const, borderWidth: 1.5, pointRadius: 0,
      },
    ],
  }), [daysInRange, daysLabels, appData.tasks, lineColor, lineColorDim, isDark]);

  const salahProgressLineData = useMemo(() => {
    const daily = daysInRange.map((d) => {
      const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')];
      if (!rec) return 0;
      return prayersList.filter((p) => rec.prayers[p]?.status === 'prayed' || rec.prayers[p]?.status === 'late').length;
    });
    const moving = daily.map((_, idx, arr) => {
      const sl = arr.slice(Math.max(0, idx - 6), idx + 1);
      return +(sl.reduce((a, b) => a + b, 0) / sl.length).toFixed(2);
    });
    return {
      labels: daysLabels,
      datasets: [
        {
          label: 'Daily Prayers (out of 5)',
          data: daily,
          borderColor: lineColor,
          backgroundColor: (ctx: ScriptableContext<'line'>) => {
            const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
            g.addColorStop(0, isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.12)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            return g;
          },
          fill: true, cubicInterpolationMode: 'monotone' as const, borderWidth: 3,
          pointBackgroundColor: lineColor, pointBorderColor: isDark ? '#000' : '#fff', pointBorderWidth: 2,
          pointRadius: daysInRange.length > 40 ? 0 : 3.5, pointHoverRadius: 7,
        },
        {
          label: '7-Day Average',
          data: moving,
          borderColor: lineColorDim, backgroundColor: 'transparent',
          borderDash: [4, 4], cubicInterpolationMode: 'monotone' as const, borderWidth: 2, pointRadius: 0,
        },
      ],
    };
  }, [daysInRange, daysLabels, appData.salahHistory, lineColor, lineColorDim, isDark]);

  const salahStackData = useMemo(() => ({
    labels: daysLabels,
    datasets: [
      { label: 'On-Time', data: daysInRange.map((d) => { const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')]; return rec ? prayersList.filter((p) => rec.prayers[p]?.status === 'prayed').length : 0; }), backgroundColor: barSolid, stack: 'salah', borderRadius: 5, borderSkipped: false },
      { label: 'Late',    data: daysInRange.map((d) => { const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')]; return rec ? prayersList.filter((p) => rec.prayers[p]?.status === 'late').length : 0; }),   backgroundColor: barMid, stack: 'salah', borderRadius: 5, borderSkipped: false },
      { label: 'Missed',  data: daysInRange.map((d) => { const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')]; return rec ? prayersList.filter((p) => rec.prayers[p]?.status === 'missed').length : 0; }), backgroundColor: barFaint, stack: 'salah', borderRadius: 5, borderSkipped: false },
    ],
  }), [daysInRange, daysLabels, appData.salahHistory, barSolid, barMid, barFaint]);

  const individualPrayerData = useMemo(() => ({
    labels: prayersList,
    datasets: [
      { label: 'On-Time', data: prayersList.map((p) => pCounts[p].prayed), backgroundColor: barSolid, borderRadius: 7, borderSkipped: false },
      { label: 'Late',    data: prayersList.map((p) => pCounts[p].late),   backgroundColor: barMid,   borderRadius: 7, borderSkipped: false },
      { label: 'Missed',  data: prayersList.map((p) => pCounts[p].missed), backgroundColor: barFaint, borderRadius: 7, borderSkipped: false },
    ],
  }), [pCounts, barSolid, barMid, barFaint]);

  const timeCatData = useMemo(() => {
    const cats: ActivityCategory[] = ['Coding', 'Study', 'Workout', 'Reading', 'Spiritual', 'Work'];
    return {
      labels: cats,
      datasets: [{
        label: 'Hours',
        data: cats.map((c) => +(filteredTimeLogs.filter((l) => l.category === c).reduce((a, b) => a + b.durationMinutes, 0) / 60).toFixed(1)),
        backgroundColor: cats.map((_, i) => {
          const alphas = [0.9, 0.75, 0.6, 0.45, 0.32, 0.2];
          return isDark ? `rgba(255,255,255,${alphas[i]})` : `rgba(0,0,0,${alphas[i]})`;
        }),
        borderRadius: 9, borderSkipped: false,
      }],
    };
  }, [filteredTimeLogs, isDark]);

  const categoryTaskData = useMemo(() => {
    const cats: TaskCategory[] = ['Coding','Study','Work','Workout','Spiritual','Personal','Finance'];
    return {
      labels: cats,
      datasets: [
        { label: 'Completed', data: cats.map((c) => filteredTasks.filter((t) => t.category === c && t.completed).length),  backgroundColor: barSolid, borderRadius: 7, borderSkipped: false },
        { label: 'Pending',   data: cats.map((c) => filteredTasks.filter((t) => t.category === c && !t.completed).length), backgroundColor: barFaint, borderRadius: 7, borderSkipped: false },
      ],
    };
  }, [filteredTasks, barSolid, barFaint]);

  // ── Shared Card Wrapper ──────────────────────────────────────────────────
  const ChartCard = ({ title, subtitle, icon, children, height = 350 }: { title: string; subtitle?: string; icon?: React.ReactNode; children: React.ReactNode; height?: number }) => (
    <div className="glass-card" style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
          {icon}
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{title}</h3>
        </div>
        {subtitle && <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      <div style={{ height: `${height}px`, width: '100%' }}>{children}</div>
    </div>
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

      {/* Header */}
      <div className="glass-card" style={{ padding: '1.75rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
            <Activity size={14} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Performance Analytics</span>
          </div>
          <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Productivity Trends</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>Tasks, Salah, and deep-work telemetry across time</p>
        </div>

        {/* Range Switcher */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-surface-elevated)', padding: '0.25rem', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
            {(['7d','30d','90d','year','all','custom'] as DateRangePreset[]).map((p) => (
              <button key={p} id={`btn-range-${p}`} onClick={() => setDatePreset(p)} style={{
                padding: '0.4rem 0.8rem', borderRadius: '9px', border: 'none',
                backgroundColor: datePreset === p ? 'var(--text-primary)' : 'transparent',
                color: datePreset === p ? 'var(--bg-app)' : 'var(--text-secondary)',
                fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', textTransform: 'uppercase',
                transition: 'all 0.2s ease',
              }}>{p}</button>
            ))}
          </div>
          {datePreset === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} style={{ padding: '0.4rem 0.6rem', fontSize: '0.78rem', borderRadius: '9px' }} />
              <span style={{ color: 'var(--text-muted)' }}>→</span>
              <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} style={{ padding: '0.4rem 0.6rem', fontSize: '0.78rem', borderRadius: '9px' }} />
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem' }}>
        {[
          { label: 'Task Completion', value: `${overallTaskRate}%`, sub: `${completedTasks.length} of ${filteredTasks.length} tasks`, icon: <CheckCircle2 size={17} /> },
          { label: 'Salah Consistency', value: `${salahRate}%`, sub: `${totalPrayedOverall} prayers recorded`, icon: <Compass size={17} /> },
          { label: 'Focus Logged', value: `${totalHours}h`, sub: `Coding · Study · Workout`, icon: <Clock size={17} /> },
          { label: 'Overdue Tasks', value: `${overdueTasks.length}`, sub: `${pendingTasks.length} pending total`, icon: <Flame size={17} /> },
        ].map(({ label, value, sub, icon }) => (
          <div key={label} className="glass-card glass-card-interactive" style={{ padding: '1.4rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', backgroundColor: 'var(--text-primary)', opacity: 0.15 }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.7rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>{label}</span>
              <div style={{ padding: '0.35rem', borderRadius: '7px', backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-secondary)' }}>{icon}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
              <div style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.03em' }}>{value}</div>
              <ArrowUpRight size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* GRAPH 1: Task Velocity */}
      <ChartCard title="Task Velocity" subtitle="Daily completed vs assigned workload" icon={<Layers size={16} style={{ color: 'var(--text-muted)' }} />}>
        <Line data={taskVelocityData} options={commonOptions} />
      </ChartCard>

      {/* GRAPH 2: Salah Progress Line */}
      <ChartCard title="Salah Progress" subtitle="Daily prayer volume (0–5) with 7-day rolling average" icon={<TrendingUp size={16} style={{ color: 'var(--text-muted)' }} />}>
        <Line data={salahProgressLineData} options={{ ...commonOptions, scales: { ...commonOptions.scales, y: { ...commonOptions.scales.y, min: 0, max: 5, ticks: { ...commonOptions.scales.y.ticks, stepSize: 1, callback: (v) => `${v}/5` } } } }} />
      </ChartCard>

      {/* GRAPH 3: Salah Stacked Bar */}
      <ChartCard title="Salah Daily Breakdown" subtitle="On-time, Late, and Missed stacked per day" icon={<Compass size={16} style={{ color: 'var(--text-muted)' }} />}>
        <Bar data={salahStackData} options={{ ...commonOptions, scales: { ...commonOptions.scales, y: { ...commonOptions.scales.y, max: 5 } } }} />
      </ChartCard>

      {/* GRAPH 4: Salah Heatmap */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
          <CalendarDays size={16} style={{ color: 'var(--text-muted)' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Salah Consistency Heatmap</h3>
        </div>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>Each cell = one day. Brighter = more prayers completed.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(36px, 1fr))', gap: '6px', padding: '1rem', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
          {daysInRange.map((d) => {
            const rec = appData.salahHistory[format(d, 'yyyy-MM-dd')];
            const count = rec ? prayersList.filter((p) => rec.prayers[p]?.status === 'prayed' || rec.prayers[p]?.status === 'late').length : 0;
            const alpha = isDark
              ? [0.05, 0.18, 0.36, 0.56, 0.78, 1.0][count]
              : [0.04, 0.14, 0.3, 0.5, 0.7, 0.9][count];
            const bg = isDark ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
            return (
              <div key={format(d, 'yyyy-MM-dd')}
                title={`${format(d, 'EEE d MMM')}: ${count}/5 prayers`}
                style={{
                  aspectRatio: '1', backgroundColor: bg, borderRadius: '7px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.65rem', fontWeight: 800,
                  color: count >= 3 ? (isDark ? '#000' : '#fff') : 'var(--text-muted)',
                  cursor: 'default', transition: 'transform 0.15s ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.15)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {format(d, 'd')}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.9rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span>0</span>
          {[0.05, 0.25, 0.5, 0.75, 1.0].map((a, i) => (
            <span key={i} style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: isDark ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`, display: 'inline-block' }} />
          ))}
          <span>5/5</span>
        </div>
      </div>

      {/* GRAPH 5: Individual Prayers */}
      <ChartCard title="Prayer-by-Prayer Performance" subtitle="On-time, Late, and Missed per Waqt">
        <Bar data={individualPrayerData} options={commonOptions} />
      </ChartCard>

      {/* GRAPH 6: Focus Hours */}
      <ChartCard title="Focus Hours by Domain" subtitle="Time tracked across Coding, Study, Workout and more" icon={<Clock size={16} style={{ color: 'var(--text-muted)' }} />}>
        <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          {[{ icon: <Code2 size={14} />, label: 'Coding', val: codingH }, { icon: <BookOpen size={14} />, label: 'Study', val: studyH }, { icon: <Dumbbell size={14} />, label: 'Workout', val: workoutH }].map(({ icon, label, val }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {icon}<span>{label}: <strong style={{ color: 'var(--text-primary)' }}>{val}h</strong></span>
            </div>
          ))}
        </div>
        <div style={{ height: '300px' }}><Bar data={timeCatData} options={commonOptions} /></div>
      </ChartCard>

      {/* GRAPH 7: Tasks by Category */}
      <ChartCard title="Tasks by Category" subtitle="Completed vs pending per domain" height={320}>
        <Bar data={categoryTaskData} options={commonOptions} />
      </ChartCard>

    </div>
  );
};
