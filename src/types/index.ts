export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskCategory = 'Work' | 'Coding' | 'Study' | 'Workout' | 'Personal' | 'Spiritual' | 'Finance' | 'Other';

export type RecurrenceType = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  completed: boolean;
  completedAt?: string; // ISO string
  createdAt: string; // ISO string
  recurrence: RecurrenceType;
  subtasks: SubTask[];
  estimatedMinutes?: number;
}

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type PrayerStatus = 'prayed' | 'late' | 'missed' | 'qaza' | 'none';

export interface DailySalahRecord {
  date: string; // YYYY-MM-DD
  prayers: {
    [key in PrayerName]: {
      status: PrayerStatus;
      loggedAt?: string;
      notes?: string;
    };
  };
}

export type ActivityCategory = 'Study' | 'Coding' | 'Workout' | 'Reading' | 'Spiritual' | 'Work' | 'Other';

export interface TimeLog {
  id: string;
  activityName: string;
  category: ActivityCategory;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  notes?: string;
}

export interface AppSettings {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  calculationMethod: 'Karachi' | 'MWL' | 'ISNA' | 'Makkah' | 'Egypt';
  madhab: 'Hanafi' | 'Shafi';
  theme: 'dark' | 'light' | 'system';
}

export interface AppData {
  tasks: Task[];
  salahHistory: Record<string, DailySalahRecord>; // Keyed by YYYY-MM-DD
  timeLogs: TimeLog[];
  settings: AppSettings;
}

export type DateRangePreset = '7d' | '30d' | '90d' | 'year' | 'all' | 'custom';
