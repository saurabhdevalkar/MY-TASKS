import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Compass, 
  Flame,
  BookOpen,
  Code2,
  Dumbbell,
  Sparkles,
  ArrowUpRight,
  Activity,
  Layers,
  CalendarDays,
  TrendingUp
} from 'lucide-react';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  BarElement, 
  ArcElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler
} from 'chart.js';
import type { ScriptableContext } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { 
  format, 
  subDays, 
  parseISO, 
  isWithinInterval, 
  startOfDay, 
  endOfDay, 
  eachDayOfInterval 
} from 'date-fns';
import type { AppData, DateRangePreset, PrayerName, TaskCategory, ActivityCategory } from '../types';

// Register Chart.js modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ProgressPageProps {
  appData: AppData;
  theme: 'dark' | 'light';
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ appData, theme }) => {
  const [datePreset, setDatePreset] = useState<DateRangePreset>('30d');
  const [customStartDate, setCustomStartDate] = useState<string>(
    format(subDays(new Date(), 30), 'yyyy-MM-dd')
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    format(new Date(), 'yyyy-MM-dd')
  );

  const isDark = theme === 'dark';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
  const textColor = isDark ? '#94A3B8' : '#64748B';

  // Compute interval based on filter preset
  const dateInterval = useMemo(() => {
    const today = new Date();
    let start: Date;
    let end: Date = today;

    switch (datePreset) {
      case '7d':
        start = subDays(today, 6);
        break;
      case '30d':
        start = subDays(today, 29);
        break;
      case '90d':
        start = subDays(today, 89);
        break;
      case 'year':
        start = subDays(today, 364);
        break;
      case 'all':
        start = subDays(today, 180);
        break;
      case 'custom':
        start = customStartDate ? parseISO(customStartDate) : subDays(today, 30);
        end = customEndDate ? parseISO(customEndDate) : today;
        break;
      default:
        start = subDays(today, 29);
    }
    return { start: startOfDay(start), end: endOfDay(end) };
  }, [datePreset, customStartDate, customEndDate]);

  const daysInRange = useMemo(() => {
    try {
      return eachDayOfInterval(dateInterval);
    } catch {
      return [new Date()];
    }
  }, [dateInterval]);

  const daysLabels = useMemo(() => {
    return daysInRange.map((d) => format(d, daysInRange.length > 40 ? 'd MMM' : 'EEE d'));
  }, [daysInRange]);

  // Tasks in range
  const filteredTasks = useMemo(() => {
    return appData.tasks.filter((t) => {
      try {
        const taskDate = parseISO(t.dueDate);
        return isWithinInterval(taskDate, dateInterval);
      } catch {
        return false;
      }
    });
  }, [appData.tasks, dateInterval]);

  // Total metrics
  const completedTasks = filteredTasks.filter((t) => t.completed);
  const pendingTasks = filteredTasks.filter((t) => !t.completed);
  const overdueTasks = filteredTasks.filter((t) => !t.completed && parseISO(t.dueDate) < startOfDay(new Date()));
  const totalTasksCount = filteredTasks.length;
  const overallTaskCompletionRate = totalTasksCount > 0 
    ? Math.round((completedTasks.length / totalTasksCount) * 100) 
    : 0;

  // Salah metrics in range
  const prayersList: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const totalPossiblePrayers = daysInRange.length * 5;

  let totalPrayedOnTime = 0;
  let totalPrayedLate = 0;
  let totalPrayedQaza = 0;
  let totalMissed = 0;

  const prayerCounts: Record<PrayerName, { prayed: number; late: number; missed: number; qaza: number }> = {
    Fajr: { prayed: 0, late: 0, missed: 0, qaza: 0 },
    Dhuhr: { prayed: 0, late: 0, missed: 0, qaza: 0 },
    Asr: { prayed: 0, late: 0, missed: 0, qaza: 0 },
    Maghrib: { prayed: 0, late: 0, missed: 0, qaza: 0 },
    Isha: { prayed: 0, late: 0, missed: 0, qaza: 0 },
  };

  daysInRange.forEach((d) => {
    const dStr = format(d, 'yyyy-MM-dd');
    const rec = appData.salahHistory[dStr];
    if (rec) {
      prayersList.forEach((p) => {
        const st = rec.prayers[p]?.status;
        if (st === 'prayed') {
          totalPrayedOnTime++;
          prayerCounts[p].prayed++;
        } else if (st === 'late') {
          totalPrayedLate++;
          prayerCounts[p].late++;
        } else if (st === 'qaza') {
          totalPrayedQaza++;
          prayerCounts[p].qaza++;
        } else if (st === 'missed') {
          totalMissed++;
          prayerCounts[p].missed++;
        }
      });
    }
  });

  const totalPrayedOverall = totalPrayedOnTime + totalPrayedLate + totalPrayedQaza;
  const salahConsistencyRate = totalPossiblePrayers > 0
    ? Math.round((totalPrayedOverall / totalPossiblePrayers) * 100)
    : 0;

  // Time logs in range
  const filteredTimeLogs = useMemo(() => {
    return appData.timeLogs.filter((log) => {
      try {
        const logDate = parseISO(log.date);
        return isWithinInterval(logDate, dateInterval);
      } catch {
        return false;
      }
    });
  }, [appData.timeLogs, dateInterval]);

  const totalMinutesLogged = filteredTimeLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalHoursLogged = (totalMinutesLogged / 60).toFixed(1);

  const codingMinutes = filteredTimeLogs.filter((l) => l.category === 'Coding').reduce((a, b) => a + b.durationMinutes, 0);
  const studyMinutes = filteredTimeLogs.filter((l) => l.category === 'Study').reduce((a, b) => a + b.durationMinutes, 0);
  const workoutMinutes = filteredTimeLogs.filter((l) => l.category === 'Workout').reduce((a, b) => a + b.durationMinutes, 0);

  // Common chart styling options
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top' as const,
        align: 'end' as const,
        labels: {
          color: textColor,
          font: { family: 'Plus Jakarta Sans', weight: 600, size: 12 },
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 16,
          boxWidth: 8,
          boxHeight: 8,
        },
      },
      tooltip: {
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)',
        titleColor: isDark ? '#F8FAFC' : '#0F172A',
        bodyColor: isDark ? '#CBD5E1' : '#334155',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
        borderWidth: 1,
        padding: 14,
        cornerRadius: 12,
        titleFont: { family: 'Plus Jakarta Sans', weight: 700, size: 13 },
        bodyFont: { family: 'Plus Jakarta Sans', weight: 500, size: 12 },
        boxPadding: 6,
        usePointStyle: true,
      },
    },
    scales: {
      x: {
        grid: { color: gridColor, drawTicks: false },
        ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 8 },
        border: { dash: [4, 4], color: 'transparent' },
      },
      y: {
        grid: { color: gridColor, drawTicks: false },
        ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 8, precision: 0 },
        border: { dash: [4, 4], color: 'transparent' },
      },
    },
  };

  // 1. Chart Data: Tasks Completed Over Time with Canvas Gradient Fill
  const taskVelocityData = useMemo(() => {
    const completedPerDay = daysInRange.map((day) => {
      const dStr = format(day, 'yyyy-MM-dd');
      return appData.tasks.filter((t) => t.completed && (t.completedAt?.startsWith(dStr) || t.dueDate === dStr)).length;
    });

    const createdPerDay = daysInRange.map((day) => {
      const dStr = format(day, 'yyyy-MM-dd');
      return appData.tasks.filter((t) => t.dueDate === dStr).length;
    });

    return {
      labels: daysLabels,
      datasets: [
        {
          label: 'Completed Tasks',
          data: completedPerDay,
          borderColor: '#10B981',
          backgroundColor: (context: ScriptableContext<'line'>) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 320);
            gradient.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
            gradient.addColorStop(1, 'rgba(16, 185, 129, 0.00)');
            return gradient;
          },
          fill: true,
          cubicInterpolationMode: 'monotone' as const,
          borderWidth: 3,
          pointBackgroundColor: '#10B981',
          pointBorderColor: isDark ? '#0F172A' : '#FFFFFF',
          pointBorderWidth: 2,
          pointRadius: daysInRange.length > 40 ? 0 : 3,
          pointHoverRadius: 6,
        },
        {
          label: 'Assigned Workload',
          data: createdPerDay,
          borderColor: '#3B82F6',
          backgroundColor: 'transparent',
          borderDash: [5, 5],
          cubicInterpolationMode: 'monotone' as const,
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
    };
  }, [daysInRange, daysLabels, appData.tasks, isDark]);

  // 2. Chart Data: Salah Progress Line Graph (Daily Prayers Prayed out of 5 + Moving Trend)
  const salahProgressLineData = useMemo(() => {
    const dailyPrayedCounts = daysInRange.map((d) => {
      const dStr = format(d, 'yyyy-MM-dd');
      const rec = appData.salahHistory[dStr];
      if (!rec) return 0;
      return prayersList.filter((p) => rec.prayers[p]?.status === 'prayed' || rec.prayers[p]?.status === 'late').length;
    });

    // 7-day moving average curve
    const movingAverageData = dailyPrayedCounts.map((_, idx, arr) => {
      const startIdx = Math.max(0, idx - 6);
      const windowSlice = arr.slice(startIdx, idx + 1);
      const sum = windowSlice.reduce((a, b) => a + b, 0);
      return +(sum / windowSlice.length).toFixed(2);
    });

    return {
      labels: daysLabels,
      datasets: [
        {
          label: 'Daily Prayers Prayed (out of 5)',
          data: dailyPrayedCounts,
          borderColor: '#10B981',
          backgroundColor: (context: ScriptableContext<'line'>) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 320);
            gradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
            gradient.addColorStop(0.5, 'rgba(6, 182, 212, 0.15)');
            gradient.addColorStop(1, 'rgba(16, 185, 129, 0.00)');
            return gradient;
          },
          fill: true,
          cubicInterpolationMode: 'monotone' as const,
          borderWidth: 3.5,
          pointBackgroundColor: '#10B981',
          pointBorderColor: isDark ? '#0F172A' : '#FFFFFF',
          pointBorderWidth: 2,
          pointRadius: daysInRange.length > 40 ? 0 : 3.5,
          pointHoverRadius: 7,
        },
        {
          label: 'Rolling 7-Day Consistency',
          data: movingAverageData,
          borderColor: '#06B6D4',
          backgroundColor: 'transparent',
          borderDash: [4, 4],
          cubicInterpolationMode: 'monotone' as const,
          borderWidth: 2.5,
          pointRadius: 0,
        },
      ],
    };
  }, [daysInRange, daysLabels, appData.salahHistory, isDark]);

  // 3. Chart Data: Daily Salah Status Trends (Full-Width Stacked Bar with Gradients)
  const salahTrendsData = useMemo(() => {
    const onTimeData = daysInRange.map((d) => {
      const dStr = format(d, 'yyyy-MM-dd');
      const rec = appData.salahHistory[dStr];
      if (!rec) return 0;
      return prayersList.filter((p) => rec.prayers[p]?.status === 'prayed').length;
    });

    const lateData = daysInRange.map((d) => {
      const dStr = format(d, 'yyyy-MM-dd');
      const rec = appData.salahHistory[dStr];
      if (!rec) return 0;
      return prayersList.filter((p) => rec.prayers[p]?.status === 'late').length;
    });

    const missedData = daysInRange.map((d) => {
      const dStr = format(d, 'yyyy-MM-dd');
      const rec = appData.salahHistory[dStr];
      if (!rec) return 0;
      return prayersList.filter((p) => rec.prayers[p]?.status === 'missed').length;
    });

    return {
      labels: daysLabels,
      datasets: [
        {
          label: 'Prayed On-Time',
          data: onTimeData,
          backgroundColor: '#10B981',
          stack: 'salah',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Late',
          data: lateData,
          backgroundColor: '#F59E0B',
          stack: 'salah',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Missed',
          data: missedData,
          backgroundColor: '#F43F5E',
          stack: 'salah',
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    };
  }, [daysInRange, daysLabels, appData.salahHistory]);

  // 4. Chart Data: Individual 5 Prayers Breakdown
  const individualPrayersData = useMemo(() => {
    return {
      labels: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
      datasets: [
        {
          label: 'On-Time',
          data: prayersList.map((p) => prayerCounts[p].prayed),
          backgroundColor: '#10B981',
          borderRadius: 8,
          borderSkipped: false,
        },
        {
          label: 'Late',
          data: prayersList.map((p) => prayerCounts[p].late),
          backgroundColor: '#F59E0B',
          borderRadius: 8,
          borderSkipped: false,
        },
        {
          label: 'Missed',
          data: prayersList.map((p) => prayerCounts[p].missed),
          backgroundColor: '#F43F5E',
          borderRadius: 8,
          borderSkipped: false,
        },
      ],
    };
  }, [prayerCounts]);

  // 5. Chart Data: Time Tracked by Category (Study, Coding, Workout, etc.)
  const timeCategoryData = useMemo(() => {
    const cats: ActivityCategory[] = ['Coding', 'Study', 'Workout', 'Reading', 'Spiritual', 'Work'];
    const minutesByCat = cats.map((cat) => {
      return filteredTimeLogs
        .filter((l) => l.category === cat)
        .reduce((sum, item) => sum + item.durationMinutes, 0);
    });

    return {
      labels: cats.map((c) => `${c}`),
      datasets: [
        {
          label: 'Focus Hours Logged',
          data: minutesByCat.map((m) => +(m / 60).toFixed(1)),
          backgroundColor: [
            '#3B82F6', // Coding (Blue)
            '#8B5CF6', // Study (Violet)
            '#10B981', // Workout (Emerald)
            '#F59E0B', // Reading (Amber)
            '#06B6D4', // Spiritual (Cyan)
            '#EC4899', // Work (Pink)
          ],
          borderRadius: 10,
          borderSkipped: false,
        },
      ],
    };
  }, [filteredTimeLogs]);

  // 6. Chart Data: Tasks by Category & Completion Rate
  const categoryTasksData = useMemo(() => {
    const cats: TaskCategory[] = ['Coding', 'Study', 'Work', 'Workout', 'Spiritual', 'Personal', 'Finance'];
    const completedCounts = cats.map((c) => filteredTasks.filter((t) => t.category === c && t.completed).length);
    const pendingCounts = cats.map((c) => filteredTasks.filter((t) => t.category === c && !t.completed).length);

    return {
      labels: cats,
      datasets: [
        {
          label: 'Completed',
          data: completedCounts,
          backgroundColor: '#10B981',
          borderRadius: 8,
          borderSkipped: false,
        },
        {
          label: 'Pending',
          data: pendingCounts,
          backgroundColor: '#3B82F6',
          borderRadius: 8,
          borderSkipped: false,
        },
      ],
    };
  }, [filteredTasks]);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.25rem' }}>
      
      {/* Top Header & Range Switcher */}
      <div className="glass-card" style={{
        padding: '1.75rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.5rem',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glow ambient background */}
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '300px',
          height: '100%',
          background: 'radial-gradient(circle at 80% 20%, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
            <span className="badge badge-medium" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#A78BFA', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
              <Activity size={13} /> Performance Analytics
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Updated in Real-Time
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
            Executive Productivity Trends
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            High-density full-width telemetry across tasks, prayer cadence, and deep work velocity
          </p>
        </div>

        {/* Date Filter Segmented Controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{
            display: 'flex',
            backgroundColor: 'var(--bg-surface-elevated)',
            padding: '0.3rem',
            borderRadius: '14px',
            border: '1px solid var(--border-subtle)',
          }}>
            {(['7d', '30d', '90d', 'year', 'all', 'custom'] as DateRangePreset[]).map((preset) => (
              <button
                key={preset}
                id={`btn-range-${preset}`}
                onClick={() => setDatePreset(preset)}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: datePreset === preset ? 'var(--accent-violet)' : 'transparent',
                  color: datePreset === preset ? '#FFFFFF' : 'var(--text-secondary)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: datePreset === preset ? '0 2px 10px rgba(139, 92, 246, 0.4)' : 'none',
                }}
              >
                {preset}
              </button>
            ))}
          </div>

          {datePreset === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', borderRadius: '10px' }}
              />
              <span style={{ color: 'var(--text-muted)' }}>→</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', borderRadius: '10px' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Metric Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1.25rem',
      }}>
        {/* Metric 1: Task Completion % */}
        <div className="glass-card glass-card-interactive" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '4px',
            background: 'linear-gradient(90deg, #10B981, #06B6D4)',
          }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
              Task Completion
            </span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', backgroundColor: 'var(--accent-emerald-glow)', color: 'var(--accent-emerald)' }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--accent-emerald)' }}>
              {overallTaskCompletionRate}%
            </div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center' }}>
              <ArrowUpRight size={14} /> High
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            {completedTasks.length} done of {totalTasksCount} total tasks
          </div>
        </div>

        {/* Metric 2: Salah Consistency */}
        <div className="glass-card glass-card-interactive" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '4px',
            background: 'linear-gradient(90deg, #06B6D4, #3B82F6)',
          }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
              Salah Consistency
            </span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#06B6D4' }}>
              <Compass size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#06B6D4' }}>
              {salahConsistencyRate}%
            </div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#06B6D4', display: 'flex', alignItems: 'center' }}>
              <Sparkles size={14} /> Nagpur
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            {totalPrayedOverall} prayers recorded in interval
          </div>
        </div>

        {/* Metric 3: Deep Focus Time */}
        <div className="glass-card glass-card-interactive" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '4px',
            background: 'linear-gradient(90deg, #8B5CF6, #EC4899)',
          }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
              Focus Time Logged
            </span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', backgroundColor: 'rgba(139, 92, 246, 0.15)', color: '#8B5CF6' }}>
              <Clock size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#8B5CF6' }}>
              {totalHoursLogged} <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>hrs</span>
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            Coding, Study & Calisthenics
          </div>
        </div>

        {/* Metric 4: Actionable Overdue vs Pending */}
        <div className="glass-card glass-card-interactive" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '4px',
            background: overdueTasks.length > 0 ? 'linear-gradient(90deg, #F43F5E, #F59E0B)' : 'linear-gradient(90deg, #10B981, #06B6D4)',
          }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
              Pending / Overdue
            </span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', backgroundColor: overdueTasks.length > 0 ? 'rgba(244, 63, 94, 0.15)' : 'var(--accent-emerald-glow)', color: overdueTasks.length > 0 ? '#F43F5E' : 'var(--accent-emerald)' }}>
              <Flame size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <div style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.03em', color: overdueTasks.length > 0 ? '#F43F5E' : 'var(--text-primary)' }}>
              {overdueTasks.length} <span style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>/ {pendingTasks.length} pending</span>
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            {overdueTasks.length === 0 ? 'Zero overdue items. Exceptional velocity!' : 'Action required on overdue tasks'}
          </div>
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 1: Tasks Completed Over Time */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <Layers size={18} style={{ color: 'var(--accent-emerald)' }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Task Velocity & Completion Volume
              </h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Daily resolved tasks vs incoming assigned volume with smooth gradient area fill
            </p>
          </div>
        </div>

        <div style={{ height: '360px', width: '100%' }}>
          <Line data={taskVelocityData} options={commonOptions} />
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 2: Salah Progress Line Graph (NEW) */}
      <div className="glass-card" style={{ padding: '2rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <TrendingUp size={18} style={{ color: 'var(--accent-emerald)' }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Salah Progress & Daily Prayer Trajectory
              </h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Daily completed prayer volume (0–5) with 7-day rolling consistency trendline
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10B981' }} />
              <span>Daily Volume (Max 5)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div style={{ width: '12px', height: '2px', backgroundColor: '#06B6D4', borderTop: '2px dashed #06B6D4' }} />
              <span>7-Day Moving Average</span>
            </div>
          </div>
        </div>

        <div style={{ height: '360px', width: '100%' }}>
          <Line
            data={salahProgressLineData}
            options={{
              ...commonOptions,
              scales: {
                ...commonOptions.scales,
                y: {
                  ...commonOptions.scales.y,
                  min: 0,
                  max: 5,
                  ticks: {
                    ...commonOptions.scales.y.ticks,
                    stepSize: 1,
                    callback: (value) => `${value}/5`,
                  },
                },
              },
            }}
          />
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 3: Salah Consistency & Status Over Time (Stacked Bar) */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <Compass size={18} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Daily Salah Consistency & Trend Stack
              </h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Stacked prayer performance breakdown (On-Time, Late, Missed) for Nagpur, India
            </p>
          </div>
        </div>

        <div style={{ height: '360px', width: '100%' }}>
          <Bar data={salahTrendsData} options={{
            ...commonOptions,
            scales: {
              ...commonOptions.scales,
              y: { ...commonOptions.scales.y, max: 5 },
            },
          }} />
        </div>
      </div>

      {/* FULL-WIDTH SECTION 4: Monthly Salah Heatmap Calendar */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <CalendarDays size={18} style={{ color: 'var(--accent-emerald)' }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Salah Consistency Heatmap Grid
              </h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              High-resolution daily matrix. Radiant emerald indicates 5/5 daily prayers completed on-time.
            </p>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(38px, 1fr))',
          gap: '8px',
          padding: '1.25rem',
          backgroundColor: 'var(--bg-surface-elevated)',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
        }}>
          {daysInRange.map((d) => {
            const dStr = format(d, 'yyyy-MM-dd');
            const rec = appData.salahHistory[dStr];
            const prayedCount = rec 
              ? prayersList.filter((p) => rec.prayers[p]?.status === 'prayed' || rec.prayers[p]?.status === 'late').length 
              : 0;

            let bgColor = 'var(--bg-surface-subtle)';
            let borderColor = 'transparent';
            let boxShadow = 'none';

            if (prayedCount === 5) {
              bgColor = '#10B981';
              borderColor = 'rgba(255, 255, 255, 0.2)';
              boxShadow = '0 0 12px rgba(16, 185, 129, 0.4)';
            } else if (prayedCount === 4) {
              bgColor = '#059669';
            } else if (prayedCount === 3) {
              bgColor = '#047857';
            } else if (prayedCount >= 1) {
              bgColor = '#065F46';
            }

            return (
              <div
                key={dStr}
                title={`${format(d, 'EEEE, MMM d, yyyy')}: ${prayedCount}/5 prayers completed`}
                style={{
                  aspectRatio: '1',
                  backgroundColor: bgColor,
                  border: `1px solid ${borderColor}`,
                  boxShadow,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: prayedCount >= 3 ? '#FFFFFF' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.15)';
                  e.currentTarget.style.zIndex = '10';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.zIndex = '1';
                }}
              >
                {format(d, 'd')}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
          <span>0 Prayers</span>
          <span style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: 'var(--bg-surface-subtle)', border: '1px solid var(--border-subtle)' }} />
          <span style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: '#065F46' }} />
          <span style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: '#047857' }} />
          <span style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: '#059669' }} />
          <span style={{ width: '14px', height: '14px', borderRadius: '4px', backgroundColor: '#10B981', boxShadow: '0 0 6px rgba(16,185,129,0.5)' }} />
          <span>5/5 (Perfect Day)</span>
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 5: Individual Prayers Breakdown */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Individual Prayer Performance (Fajr, Dhuhr, Asr, Maghrib, Isha)
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Identify on-time reliability vs late/missed rates for each individual waqt
            </p>
          </div>
        </div>

        <div style={{ height: '360px', width: '100%' }}>
          <Bar data={individualPrayersData} options={commonOptions} />
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 6: Time Tracked by Category */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Focus & Habit Hours Logged by Domain
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Study, Coding, Fitness & Deep Work time distribution
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Code2 size={16} style={{ color: '#3B82F6' }} />
              <span>Coding: <strong style={{ color: 'var(--text-primary)' }}>{(codingMinutes / 60).toFixed(1)}h</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <BookOpen size={16} style={{ color: '#8B5CF6' }} />
              <span>Study: <strong style={{ color: 'var(--text-primary)' }}>{(studyMinutes / 60).toFixed(1)}h</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Dumbbell size={16} style={{ color: '#10B981' }} />
              <span>Workout: <strong style={{ color: 'var(--text-primary)' }}>{(workoutMinutes / 60).toFixed(1)}h</strong></span>
            </div>
          </div>
        </div>

        <div style={{ height: '340px', width: '100%' }}>
          <Bar data={timeCategoryData} options={commonOptions} />
        </div>
      </div>

      {/* FULL-WIDTH GRAPH 7: Task Category Breakdown */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Tasks Volume & Completion Status by Category
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Completed vs in-progress tasks across Engineering, Academics, Fitness, Spiritual & Personal
            </p>
          </div>
        </div>

        <div style={{ height: '340px', width: '100%' }}>
          <Bar data={categoryTasksData} options={commonOptions} />
        </div>
      </div>

    </div>
  );
};
