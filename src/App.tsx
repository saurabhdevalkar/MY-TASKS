import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import type { NavTab } from './components/Navbar';
import { TasksPage } from './components/TasksPage';
import { SalahPage } from './components/SalahPage';
import { ProgressPage } from './components/ProgressPage';
import { BackupModal } from './components/BackupModal';
import { TimeLoggerModal } from './components/TimeLoggerModal';
import type { AppData, Task, PrayerName, PrayerStatus, TimeLog, AppSettings } from './types';
import { loadAppData, saveAppData } from './utils/storage';
import { format } from 'date-fns';

export function App() {
  const [appData, setAppData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<NavTab>('tasks');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return appData.settings.theme === 'light' ? 'light' : 'dark';
  });
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isTimeLoggerOpen, setIsTimeLoggerOpen] = useState(false);

  // Sync theme attribute on document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Auto-save appData on changes
  const handleUpdateAppData = (newData: AppData) => {
    setAppData(newData);
    saveAppData(newData);
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    const updated: AppData = {
      ...appData,
      settings: { ...appData.settings, theme: nextTheme },
    };
    handleUpdateAppData(updated);
  };

  // Task Actions
  const handleAddTask = (taskInput: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...taskInput,
      id: 'task-' + Date.now(),
      createdAt: new Date().toISOString(),
    };
    const updated: AppData = {
      ...appData,
      tasks: [newTask, ...appData.tasks],
    };
    handleUpdateAppData(updated);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
    };
    handleUpdateAppData(updated);
  };

  const handleDeleteTask = (taskId: string) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.filter((t) => t.id !== taskId),
    };
    handleUpdateAppData(updated);
  };

  const handleToggleTask = (taskId: string) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.map((t) => {
        if (t.id === taskId) {
          const nextCompleted = !t.completed;
          return {
            ...t,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          };
        }
        return t;
      }),
    };
    handleUpdateAppData(updated);
  };

  const handleToggleSubTask = (taskId: string, subtaskId: string) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.map((t) => {
        if (t.id === taskId) {
          const updatedSubtasks = (t.subtasks || []).map((sub) => {
            if (sub.id === subtaskId) {
              return { ...sub, completed: !sub.completed };
            }
            return sub;
          });
          return { ...t, subtasks: updatedSubtasks };
        }
        return t;
      }),
    };
    handleUpdateAppData(updated);
  };

  const handleAddSubTask = (taskId: string, title: string) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.map((t) => {
        if (t.id === taskId) {
          const newSub = { id: 'sub-' + Date.now(), title, completed: false };
          return { ...t, subtasks: [...(t.subtasks || []), newSub] };
        }
        return t;
      }),
    };
    handleUpdateAppData(updated);
  };

  const handleDeleteSubTask = (taskId: string, subtaskId: string) => {
    const updated: AppData = {
      ...appData,
      tasks: appData.tasks.map((t) => {
        if (t.id === taskId) {
          return { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId) };
        }
        return t;
      }),
    };
    handleUpdateAppData(updated);
  };

  // Salah Actions
  const handleUpdatePrayerStatus = (dateStr: string, prayer: PrayerName, status: PrayerStatus) => {
    const existingDayRecord = appData.salahHistory[dateStr] || {
      date: dateStr,
      prayers: {
        Fajr: { status: 'none' },
        Dhuhr: { status: 'none' },
        Asr: { status: 'none' },
        Maghrib: { status: 'none' },
        Isha: { status: 'none' },
      },
    };

    const updatedDay = {
      ...existingDayRecord,
      prayers: {
        ...existingDayRecord.prayers,
        [prayer]: {
          status,
          loggedAt: new Date().toISOString(),
        },
      },
    };

    const updated: AppData = {
      ...appData,
      salahHistory: {
        ...appData.salahHistory,
        [dateStr]: updatedDay,
      },
    };
    handleUpdateAppData(updated);
  };

  const handleUpdateSettings = (newSettings: AppSettings) => {
    const updated: AppData = {
      ...appData,
      settings: newSettings,
    };
    handleUpdateAppData(updated);
  };

  // Time Log Actions
  const handleSaveTimeLog = (logInput: Omit<TimeLog, 'id' | 'timestamp'>) => {
    const newLog: TimeLog = {
      ...logInput,
      id: 'log-' + Date.now(),
      timestamp: new Date().toISOString(),
    };
    const updated: AppData = {
      ...appData,
      timeLogs: [newLog, ...appData.timeLogs],
    };
    handleUpdateAppData(updated);
  };

  // Today metrics for Navbar chips
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayTasksList = appData.tasks.filter((t) => t.dueDate === todayStr);
  const todayTasksCompleted = todayTasksList.filter((t) => t.completed).length;

  const todaySalahRec = appData.salahHistory[todayStr];
  const prayersList: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const todaySalahCompleted = todaySalahRec
    ? prayersList.filter((p) => todaySalahRec.prayers[p]?.status === 'prayed' || todaySalahRec.prayers[p]?.status === 'late').length
    : 0;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenBackupModal={() => setIsBackupModalOpen(true)}
        onOpenTimeLogger={() => setIsTimeLoggerOpen(true)}
        todaySalahCompletedCount={todaySalahCompleted}
        todayTasksCompletedCount={todayTasksCompleted}
        todayTasksTotalCount={todayTasksList.length}
      />

      <main className="app-container" style={{ flex: 1 }}>
        {activeTab === 'tasks' && (
          <TasksPage
            tasks={appData.tasks}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onToggleTask={handleToggleTask}
            onToggleSubTask={handleToggleSubTask}
            onAddSubTask={handleAddSubTask}
            onDeleteSubTask={handleDeleteSubTask}
          />
        )}

        {activeTab === 'salah' && (
          <SalahPage
            salahHistory={appData.salahHistory}
            settings={appData.settings}
            onUpdatePrayerStatus={handleUpdatePrayerStatus}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressPage
            appData={appData}
            theme={theme}
          />
        )}
      </main>

      <footer style={{
        textAlign: 'center',
        padding: '2rem 1rem',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        borderTop: '1px solid var(--border-subtle)',
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <strong>Clarity Hub</strong> • Offline-First Personal Productivity & Salah Tracker
          </div>
          <div>
            Nagpur, MH, India • Stored Locally in Browser
          </div>
        </div>
      </footer>

      <BackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        appData={appData}
        onDataUpdated={handleUpdateAppData}
      />

      <TimeLoggerModal
        isOpen={isTimeLoggerOpen}
        onClose={() => setIsTimeLoggerOpen(false)}
        onSaveLog={handleSaveTimeLog}
      />
    </div>
  );
}

export default App;
