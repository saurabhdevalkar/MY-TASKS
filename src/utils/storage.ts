import type { AppData, Task, DailySalahRecord, TimeLog, AppSettings, PrayerStatus, PrayerName } from '../types';
import { format, subDays } from 'date-fns';
import { NAGPUR_COORDINATES } from './prayerEngine';

const STORAGE_KEY = 'clarity_productivity_app_data_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  city: NAGPUR_COORDINATES.city,
  country: NAGPUR_COORDINATES.country,
  latitude: NAGPUR_COORDINATES.latitude,
  longitude: NAGPUR_COORDINATES.longitude,
  calculationMethod: 'Karachi',
  madhab: 'Hanafi',
  theme: 'dark',
};

// Generate high quality seed data for recent 30 days if fresh install
export function generateSeedData(): AppData {
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  // Sample tasks
  const sampleTasks: Task[] = [
    {
      id: 'task-1',
      title: 'Review System Architecture & API Contracts',
      description: 'Go through the microservices endpoints and finalize data schema specifications.',
      category: 'Work',
      priority: 'urgent',
      dueDate: todayStr,
      dueTime: '15:00',
      completed: false,
      createdAt: subDays(today, 1).toISOString(),
      recurrence: 'none',
      subtasks: [
        { id: 'sub-1', title: 'Check user authentication flow', completed: true },
        { id: 'sub-2', title: 'Verify rate limiting policy', completed: false },
        { id: 'sub-3', title: 'Update OpenAPI documentation', completed: false },
      ],
      estimatedMinutes: 60,
    },
    {
      id: 'task-2',
      title: 'Deep Work: React & State Management Optimization',
      description: 'Refactor store reducers and add caching layer for fast UI response.',
      category: 'Coding',
      priority: 'high',
      dueDate: todayStr,
      dueTime: '18:30',
      completed: true,
      completedAt: new Date().toISOString(),
      createdAt: subDays(today, 2).toISOString(),
      recurrence: 'weekdays',
      subtasks: [
        { id: 'sub-4', title: 'Profile render bottleneck in list view', completed: true },
        { id: 'sub-5', title: 'Implement memoized selectors', completed: true },
      ],
      estimatedMinutes: 90,
    },
    {
      id: 'task-3',
      title: 'Morning Quran recitation & Surah Kahf review',
      description: 'Spend 20-30 minutes with Tadabbur and translation.',
      category: 'Spiritual',
      priority: 'high',
      dueDate: todayStr,
      dueTime: '06:30',
      completed: true,
      completedAt: new Date().toISOString(),
      createdAt: subDays(today, 5).toISOString(),
      recurrence: 'daily',
      subtasks: [],
      estimatedMinutes: 30,
    },
    {
      id: 'task-4',
      title: 'Calculus & Algorithm Practice',
      description: 'Solve 3 graph theory problems on LeetCode / competitive programming.',
      category: 'Study',
      priority: 'medium',
      dueDate: todayStr,
      dueTime: '20:00',
      completed: false,
      createdAt: subDays(today, 1).toISOString(),
      recurrence: 'none',
      subtasks: [
        { id: 'sub-6', title: 'Dijkstra shortest path review', completed: true },
        { id: 'sub-7', title: 'Topological sort practice problem', completed: false },
      ],
      estimatedMinutes: 45,
    },
    {
      id: 'task-5',
      title: 'Evening Calisthenics & Cardio session',
      description: '45 mins pull-ups, push-ups, squats and 3km jog around Seminary Hills Nagpur.',
      category: 'Workout',
      priority: 'medium',
      dueDate: todayStr,
      dueTime: '18:00',
      completed: false,
      createdAt: today.toISOString(),
      recurrence: 'daily',
      subtasks: [
        { id: 'sub-8', title: 'Warmup & dynamic stretching', completed: false },
        { id: 'sub-9', title: '4 sets of weighted pull-ups', completed: false },
        { id: 'sub-10', title: 'Core circuit & cool down', completed: false },
      ],
      estimatedMinutes: 50,
    },
    {
      id: 'task-6',
      title: 'Prepare Monthly Budget & Expense Analytics',
      description: 'Export bank statements and categorize utilities & savings.',
      category: 'Finance',
      priority: 'low',
      dueDate: format(subDays(today, -2), 'yyyy-MM-dd'),
      dueTime: '17:00',
      completed: false,
      createdAt: subDays(today, 3).toISOString(),
      recurrence: 'monthly',
      subtasks: [],
      estimatedMinutes: 30,
    },
    {
      id: 'task-7',
      title: 'Complete System Design Chapter 4',
      description: 'Distributed cache architectures and CDN edge replication.',
      category: 'Study',
      priority: 'medium',
      dueDate: format(subDays(today, 1), 'yyyy-MM-dd'), // Overdue for demo
      dueTime: '12:00',
      completed: false,
      createdAt: subDays(today, 4).toISOString(),
      recurrence: 'none',
      subtasks: [],
      estimatedMinutes: 60,
    },
  ];

  // Generate 45 past completed tasks for rich historical analytics
  for (let i = 1; i <= 35; i++) {
    const d = subDays(today, i);
    const dStr = format(d, 'yyyy-MM-dd');
    const count = (i % 3) + 2;
    for (let c = 0; c < count; c++) {
      const cats: Task['category'][] = ['Coding', 'Study', 'Work', 'Workout', 'Spiritual', 'Personal'];
      const prios: Task['priority'][] = ['low', 'medium', 'high', 'urgent'];
      const cat = cats[(i + c) % cats.length];
      const prio = prios[(i * 2 + c) % prios.length];
      sampleTasks.push({
        id: `hist-task-${i}-${c}`,
        title: `${cat} Task: ${cat === 'Coding' ? 'Feature Implementation & Unit Tests' : cat === 'Study' ? 'Research Paper & Notes Review' : cat === 'Workout' ? 'Strength Session & HIIT' : 'Operational Checklist'} #${i}`,
        category: cat,
        priority: prio,
        dueDate: dStr,
        completed: true,
        completedAt: new Date(d.getTime() + (14 + c) * 3600000).toISOString(),
        createdAt: subDays(d, 1).toISOString(),
        recurrence: 'none',
        subtasks: [],
      });
    }
  }

  // Generate 35 days of Salah history
  const salahHistory: Record<string, DailySalahRecord> = {};
  const prayers: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  for (let i = 0; i <= 40; i++) {
    const d = subDays(today, i);
    const dStr = format(d, 'yyyy-MM-dd');
    const dayRecord: DailySalahRecord = {
      date: dStr,
      prayers: {
        Fajr: { status: 'prayed' },
        Dhuhr: { status: 'prayed' },
        Asr: { status: 'prayed' },
        Maghrib: { status: 'prayed' },
        Isha: { status: 'prayed' },
      },
    };

    // Realistic variation
    if (i === 0) {
      dayRecord.prayers.Fajr = { status: 'prayed', loggedAt: new Date().toISOString() };
      dayRecord.prayers.Dhuhr = { status: 'prayed', loggedAt: new Date().toISOString() };
      dayRecord.prayers.Asr = { status: 'none' };
      dayRecord.prayers.Maghrib = { status: 'none' };
      dayRecord.prayers.Isha = { status: 'none' };
    } else {
      prayers.forEach((p, idx) => {
        const rand = (i * 7 + idx * 13) % 100;
        let status: PrayerStatus = 'prayed';
        if (rand < 76) {
          status = 'prayed';
        } else if (rand < 90) {
          status = 'late';
        } else if (rand < 96) {
          status = 'qaza';
        } else {
          status = 'missed';
        }
        dayRecord.prayers[p] = { status, loggedAt: new Date(d.getTime() + (idx * 3 + 5) * 3600000).toISOString() };
      });
    }

    salahHistory[dStr] = dayRecord;
  }

  // Generate time logs for study/coding/workout
  const sampleTimeLogs: TimeLog[] = [];
  
  for (let i = 0; i <= 30; i++) {
    const d = subDays(today, i);
    const dStr = format(d, 'yyyy-MM-dd');

    // Coding session
    sampleTimeLogs.push({
      id: `log-code-${i}`,
      activityName: 'Frontend Architecture & Algorithms',
      category: 'Coding',
      durationMinutes: 75 + (i % 4) * 20,
      date: dStr,
      timestamp: new Date(d.getTime() + 10 * 3600000).toISOString(),
    });

    // Study session
    if (i % 2 === 0) {
      sampleTimeLogs.push({
        id: `log-study-${i}`,
        activityName: 'Distributed Systems & Math',
        category: 'Study',
        durationMinutes: 45 + (i % 3) * 15,
        date: dStr,
        timestamp: new Date(d.getTime() + 15 * 3600000).toISOString(),
      });
    }

    // Workout session
    if (i % 3 !== 0) {
      sampleTimeLogs.push({
        id: `log-workout-${i}`,
        activityName: 'Calisthenics & 5k Run',
        category: 'Workout',
        durationMinutes: 40 + (i % 2) * 15,
        date: dStr,
        timestamp: new Date(d.getTime() + 18 * 3600000).toISOString(),
      });
    }
  }

  return {
    tasks: sampleTasks,
    salahHistory,
    timeLogs: sampleTimeLogs,
    settings: DEFAULT_SETTINGS,
  };
}

export function loadAppData(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      const initial = generateSeedData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(saved) as AppData;
    if (!parsed.tasks || !parsed.salahHistory || !parsed.timeLogs) {
      const fallback = generateSeedData();
      saveAppData(fallback);
      return fallback;
    }
    return parsed;
  } catch (error) {
    console.error('Error loading app data from localStorage:', error);
    const fallback = generateSeedData();
    saveAppData(fallback);
    return fallback;
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving app data to localStorage:', error);
  }
}

export function exportAppDataToJson(data: AppData): void {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `productivity_hub_backup_${format(new Date(), 'yyyy-MM-dd_HHmm')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importAppDataFromJson(jsonString: string): AppData {
  const parsed = JSON.parse(jsonString);
  if (!parsed.tasks || !parsed.salahHistory) {
    throw new Error('Invalid backup file format: missing essential keys.');
  }
  saveAppData(parsed);
  return parsed;
}

export function resetToSampleData(): AppData {
  const fresh = generateSeedData();
  saveAppData(fresh);
  return fresh;
}

export function clearAllData(): AppData {
  const blank: AppData = {
    tasks: [],
    salahHistory: {},
    timeLogs: [],
    settings: DEFAULT_SETTINGS,
  };
  saveAppData(blank);
  return blank;
}
