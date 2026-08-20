import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Repeat, 
  Search, 
  ChevronDown, 
  ChevronRight, 
  Sparkles, 
  ListPlus,
  X
} from 'lucide-react';
import { format, isToday, isBefore, isAfter, parseISO, startOfDay } from 'date-fns';
import confetti from 'canvas-confetti';
import type { Task, Priority, TaskCategory, RecurrenceType } from '../types';

interface TasksPageProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  onToggleSubTask: (taskId: string, subtaskId: string) => void;
  onAddSubTask: (taskId: string, title: string) => void;
  onDeleteSubTask: (taskId: string, subtaskId: string) => void;
}

type TabFilter = 'today' | 'upcoming' | 'overdue' | 'all';

export const TasksPage: React.FC<TasksPageProps> = ({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleTask,
  onToggleSubTask,
  onAddSubTask,
  onDeleteSubTask,
}) => {
  const [tabFilter, setTabFilter] = useState<TabFilter>('today');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // New task form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState<TaskCategory>('Coding');
  const [formPriority, setFormPriority] = useState<Priority>('high');
  const [formDueDate, setFormDueDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [formDueTime, setFormDueTime] = useState<string>('');
  const [formRecurrence, setFormRecurrence] = useState<RecurrenceType>('none');
  const [formSubtasks, setFormSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');

  // Quick inline subtask input on card
  const [quickSubtaskInput, setQuickSubtaskInput] = useState<{ [taskId: string]: string }>({});

  const todayDateStr = format(new Date(), 'yyyy-MM-dd');
  const todayStart = startOfDay(new Date());

  // Today metrics
  const todayTasks = useMemo(() => {
    return tasks.filter((t) => t.dueDate === todayDateStr);
  }, [tasks, todayDateStr]);

  const todayCompleted = useMemo(() => {
    return todayTasks.filter((t) => t.completed).length;
  }, [todayTasks]);

  const todayTotal = todayTasks.length;
  const todayProgressPercent = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchDesc = task.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }

      // Category
      if (selectedCategory !== 'All' && task.category !== selectedCategory) {
        return false;
      }

      // Tab filters
      const taskDate = parseISO(task.dueDate);
      if (tabFilter === 'today') {
        return isToday(taskDate) || task.dueDate === todayDateStr;
      }
      if (tabFilter === 'upcoming') {
        return isAfter(taskDate, todayStart) && task.dueDate !== todayDateStr && !task.completed;
      }
      if (tabFilter === 'overdue') {
        return isBefore(taskDate, todayStart) && !task.completed;
      }
      return true;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const prioOrder: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      if (prioOrder[a.priority] !== prioOrder[b.priority]) {
        return prioOrder[a.priority] - prioOrder[b.priority];
      }
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [tasks, tabFilter, selectedCategory, searchQuery, todayDateStr, todayStart]);

  const handleOpenAddModal = () => {
    setEditingTaskId(null);
    setFormTitle('');
    setFormDescription('');
    setFormCategory('Coding');
    setFormPriority('high');
    setFormDueDate(format(new Date(), 'yyyy-MM-dd'));
    setFormDueTime('');
    setFormRecurrence('none');
    setFormSubtasks([]);
    setShowAddModal(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormDescription(task.description || '');
    setFormCategory(task.category);
    setFormPriority(task.priority);
    setFormDueDate(task.dueDate);
    setFormDueTime(task.dueTime || '');
    setFormRecurrence(task.recurrence);
    setFormSubtasks(task.subtasks || []);
    setShowAddModal(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) {
        onUpdateTask({
          ...existing,
          title: formTitle.trim(),
          description: formDescription.trim() || undefined,
          category: formCategory,
          priority: formPriority,
          dueDate: formDueDate,
          dueTime: formDueTime || undefined,
          recurrence: formRecurrence,
          subtasks: formSubtasks,
        });
      }
    } else {
      onAddTask({
        title: formTitle.trim(),
        description: formDescription.trim() || undefined,
        category: formCategory,
        priority: formPriority,
        dueDate: formDueDate,
        dueTime: formDueTime || undefined,
        completed: false,
        recurrence: formRecurrence,
        subtasks: formSubtasks,
      });
    }

    setShowAddModal(false);
  };

  const handleAddModalSubtask = () => {
    if (!newSubtaskInput.trim()) return;
    setFormSubtasks((prev) => [
      ...prev,
      { id: 'sub-' + Date.now(), title: newSubtaskInput.trim(), completed: false },
    ]);
    setNewSubtaskInput('');
  };

  const handleToggleTaskWithConfetti = (taskId: string, currentlyCompleted: boolean) => {
    if (!currentlyCompleted) {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.8 },
      });
    }
    onToggleTask(taskId);
  };

  const handleQuickAddSubtask = (taskId: string) => {
    const text = quickSubtaskInput[taskId];
    if (!text || !text.trim()) return;
    onAddSubTask(taskId, text.trim());
    setQuickSubtaskInput((prev) => ({ ...prev, [taskId]: '' }));
  };

  const categories: (TaskCategory | 'All')[] = [
    'All',
    'Coding',
    'Study',
    'Work',
    'Workout',
    'Spiritual',
    'Personal',
    'Finance',
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Top Banner: Daily Velocity */}
      <div className="glass-card" style={{
        padding: '1.75rem 2.25rem',
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, var(--bg-surface) 60%, var(--bg-surface-elevated) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.5rem',
        border: '1px solid rgba(59, 130, 246, 0.25)',
      }}>
        <div style={{ flex: '1 1 320px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-blue)' }}>
              Daily Task Velocity
            </span>
            {todayProgressPercent === 100 && todayTotal > 0 && (
              <span className="badge badge-prayed" style={{ fontSize: '0.75rem' }}>
                <Sparkles size={13} /> 100% Crushed
              </span>
            )}
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.85rem' }}>
            {todayCompleted} of {todayTotal} tasks completed today ({todayProgressPercent}%)
          </h2>

          {/* Glowing progress bar */}
          <div style={{
            width: '100%',
            height: '10px',
            backgroundColor: 'var(--bg-surface-subtle)',
            borderRadius: '999px',
            overflow: 'hidden',
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)',
          }}>
            <div style={{
              width: `${todayProgressPercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #3B82F6 0%, #10B981 100%)',
              borderRadius: '999px',
              transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: '0 0 12px rgba(16, 185, 129, 0.5)',
            }} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            id="btn-add-task"
            onClick={handleOpenAddModal}
            className="btn-primary"
            style={{ padding: '0.75rem 1.6rem', fontSize: '0.95rem', borderRadius: '14px' }}
          >
            <Plus size={18} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        {/* Sub Tabs: Today / Upcoming / Overdue / All */}
        <div style={{
          display: 'flex',
          gap: '0.35rem',
          backgroundColor: 'var(--bg-surface)',
          padding: '0.3rem',
          borderRadius: '14px',
          border: '1px solid var(--border-subtle)',
        }}>
          {(['today', 'upcoming', 'overdue', 'all'] as TabFilter[]).map((tab) => {
            const count = tasks.filter((t) => {
              const d = parseISO(t.dueDate);
              if (tab === 'today') return isToday(d) || t.dueDate === todayDateStr;
              if (tab === 'upcoming') return isAfter(d, todayStart) && t.dueDate !== todayDateStr && !t.completed;
              if (tab === 'overdue') return isBefore(d, todayStart) && !t.completed;
              return true;
            }).length;

            return (
              <button
                key={tab}
                id={`filter-${tab}`}
                onClick={() => setTabFilter(tab)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: tabFilter === tab ? 'var(--bg-surface-elevated)' : 'transparent',
                  color: tabFilter === tab ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: tabFilter === tab ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  textTransform: 'capitalize',
                  borderBottom: tabFilter === tab ? '2px solid var(--accent-blue)' : '2px solid transparent',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>{tab}</span>
                <span style={{
                  fontSize: '0.7rem',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '999px',
                  backgroundColor: tab === 'overdue' && count > 0 ? 'rgba(244, 63, 94, 0.2)' : 'var(--bg-surface-subtle)',
                  color: tab === 'overdue' && count > 0 ? '#F43F5E' : 'inherit',
                  fontWeight: 700,
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 320px', maxWidth: '500px' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              id="input-task-search"
              type="text"
              placeholder="Search tasks, descriptions, or subtasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', paddingLeft: '2.5rem' }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '0.85rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '0.4rem 0.9rem',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: selectedCategory === cat ? 700 : 500,
              whiteSpace: 'nowrap',
              border: '1px solid',
              borderColor: selectedCategory === cat ? 'var(--accent-blue)' : 'var(--border-subtle)',
              backgroundColor: selectedCategory === cat ? 'var(--accent-blue-glow)' : 'var(--bg-surface)',
              color: selectedCategory === cat ? 'var(--accent-blue)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        {filteredTasks.length === 0 ? (
          <div className="glass-card" style={{
            padding: '4rem 1.5rem',
            textAlign: 'center',
            color: 'var(--text-secondary)',
          }}>
            <CheckCircle2 size={48} style={{ color: 'var(--accent-emerald)', margin: '0 auto 1rem auto', opacity: 0.7 }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              No tasks found in this view
            </h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              {tabFilter === 'today' ? "You're all caught up for today!" : "Create a new task to stay organized."}
            </p>
            <button onClick={handleOpenAddModal} className="btn-primary">
              <Plus size={16} />
              <span>Create Task</span>
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isExpanded = expandedTaskId === task.id;
            const subtaskCompletedCount = task.subtasks?.filter((s) => s.completed).length || 0;
            const subtaskTotalCount = task.subtasks?.length || 0;
            const isOverdue = !task.completed && isBefore(parseISO(task.dueDate), todayStart);

            return (
              <div
                key={task.id}
                className="glass-card glass-card-interactive"
                style={{
                  padding: '1.25rem 1.5rem',
                  borderLeft: `4px solid ${
                    task.completed 
                      ? 'var(--accent-emerald)' 
                      : task.priority === 'urgent' 
                        ? '#F43F5E' 
                        : task.priority === 'high' 
                          ? '#F59E0B' 
                          : task.priority === 'medium' 
                            ? '#3B82F6' 
                            : 'var(--text-muted)'
                  }`,
                  opacity: task.completed ? 0.75 : 1,
                  borderRadius: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1.25rem' }}>
                  {/* Left */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: 1 }}>
                    <button
                      id={`btn-toggle-task-${task.id}`}
                      onClick={() => handleToggleTaskWithConfetti(task.id, task.completed)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: task.completed ? 'var(--accent-emerald)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        marginTop: '0.15rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'transform 0.15s ease',
                      }}
                    >
                      {task.completed ? (
                        <CheckCircle2 size={24} style={{ color: 'var(--accent-emerald)' }} />
                      ) : (
                        <Circle size={24} />
                      )}
                    </button>

                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.55rem',
                        marginBottom: '0.35rem',
                      }}>
                        <span style={{
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          textDecoration: task.completed ? 'line-through' : 'none',
                          color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                        }}>
                          {task.title}
                        </span>

                        <span className={`badge badge-${task.priority}`} style={{ textTransform: 'capitalize' }}>
                          {task.priority}
                        </span>

                        <span style={{
                          fontSize: '0.725rem',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-surface-elevated)',
                          color: 'var(--text-secondary)',
                          fontWeight: 600,
                        }}>
                          {task.category}
                        </span>

                        {task.recurrence !== 'none' && (
                          <span style={{
                            fontSize: '0.725rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            color: 'var(--accent-violet)',
                            backgroundColor: 'rgba(139, 92, 246, 0.15)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '8px',
                            fontWeight: 700,
                          }}>
                            <Repeat size={12} />
                            <span style={{ textTransform: 'capitalize' }}>{task.recurrence}</span>
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p style={{
                          fontSize: '0.875rem',
                          color: 'var(--text-secondary)',
                          marginBottom: '0.6rem',
                          lineHeight: 1.5,
                        }}>
                          {task.description}
                        </p>
                      )}

                      {/* Due date & Subtask summary tag */}
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          color: isOverdue ? '#F43F5E' : task.dueDate === todayDateStr ? 'var(--accent-blue)' : 'inherit',
                          fontWeight: isOverdue || task.dueDate === todayDateStr ? 700 : 400,
                        }}>
                          <Calendar size={14} />
                          <span>
                            {task.dueDate === todayDateStr ? 'Today' : task.dueDate}
                            {task.dueTime ? ` at ${task.dueTime}` : ''}
                          </span>
                          {isOverdue && <span style={{ color: '#F43F5E', fontWeight: 800 }}>(Overdue)</span>}
                        </div>

                        {subtaskTotalCount > 0 && (
                          <button
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              background: 'none',
                              border: 'none',
                              color: 'var(--accent-blue)',
                              cursor: 'pointer',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                            }}
                          >
                            <ListPlus size={14} />
                            <span>
                              {subtaskCompletedCount}/{subtaskTotalCount} subtasks
                            </span>
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button
                      onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                      title="Toggle subtasks checklist"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        padding: '0.45rem',
                        cursor: 'pointer',
                        borderRadius: '8px',
                      }}
                    >
                      <ListPlus size={17} />
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(task)}
                      title="Edit Task"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        padding: '0.45rem',
                        cursor: 'pointer',
                        borderRadius: '8px',
                      }}
                    >
                      <Edit3 size={17} />
                    </button>
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      title="Delete Task"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        padding: '0.45rem',
                        cursor: 'pointer',
                        borderRadius: '8px',
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {/* Subtasks checklist */}
                {isExpanded && (
                  <div style={{
                    marginTop: '1.2rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Subtasks Checklist
                    </div>

                    {task.subtasks?.map((sub) => (
                      <div
                        key={sub.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: '10px',
                          backgroundColor: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <button
                          onClick={() => onToggleSubTask(task.id, sub.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            color: sub.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                            textDecoration: sub.completed ? 'line-through' : 'none',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                            textAlign: 'left',
                            flex: 1,
                          }}
                        >
                          {sub.completed ? (
                            <CheckCircle2 size={16} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
                          ) : (
                            <Circle size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          )}
                          <span>{sub.title}</span>
                        </button>
                        <button
                          onClick={() => onDeleteSubTask(task.id, sub.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '0.2rem',
                          }}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}

                    {/* Quick add subtask */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                      <input
                        type="text"
                        placeholder="Add a step / subtask..."
                        value={quickSubtaskInput[task.id] || ''}
                        onChange={(e) => setQuickSubtaskInput({ ...quickSubtaskInput, [task.id]: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleQuickAddSubtask(task.id);
                        }}
                        style={{ flex: 1, padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                      />
                      <button
                        onClick={() => handleQuickAddSubtask(task.id)}
                        className="btn-secondary"
                        style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Task Create / Edit Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          padding: '1rem',
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '580px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            position: 'relative',
          }}>
            <button
              onClick={() => setShowAddModal(false)}
              style={{
                position: 'absolute',
                top: '1.5rem',
                right: '1.5rem',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <X size={22} />
            </button>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
              {editingTaskId ? 'Edit Task' : 'Create New Task'}
            </h3>

            <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Task Title *
                </label>
                <input
                  id="input-task-title"
                  type="text"
                  required
                  placeholder="e.g. Implement Redis distributed caching architecture"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Description / Notes
                </label>
                <textarea
                  placeholder="Add details, acceptance criteria, or links..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={2}
                  style={{ width: '100%', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as TaskCategory)}
                    style={{ width: '100%' }}
                  >
                    <option value="Coding">Coding</option>
                    <option value="Study">Study</option>
                    <option value="Work">Work</option>
                    <option value="Workout">Workout</option>
                    <option value="Spiritual">Spiritual</option>
                    <option value="Personal">Personal</option>
                    <option value="Finance">Finance</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as Priority)}
                    style={{ width: '100%' }}
                  >
                    <option value="urgent">🔴 Urgent</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🔵 Medium</option>
                    <option value="low">⚪ Low</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Due Time
                  </label>
                  <input
                    type="time"
                    value={formDueTime}
                    onChange={(e) => setFormDueTime(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Recurrence
                  </label>
                  <select
                    value={formRecurrence}
                    onChange={(e) => setFormRecurrence(e.target.value as RecurrenceType)}
                    style={{ width: '100%' }}
                  >
                    <option value="none">Does not repeat</option>
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays (Mon-Fri)</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              {/* Subtasks builder */}
              <div style={{
                padding: '1.25rem',
                backgroundColor: 'var(--bg-surface-elevated)',
                borderRadius: '14px',
                border: '1px solid var(--border-subtle)',
              }}>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '0.6rem', textTransform: 'uppercase' }}>
                  Subtasks Breakdown
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.85rem' }}>
                  {formSubtasks.map((st, idx) => (
                    <div key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                      <span>• {st.title}</span>
                      <button
                        type="button"
                        onClick={() => setFormSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ background: 'none', border: 'none', color: '#F43F5E', cursor: 'pointer' }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Add a subtask step..."
                    value={newSubtaskInput}
                    onChange={(e) => setNewSubtaskInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddModalSubtask();
                      }
                    }}
                    style={{ flex: 1, padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                  />
                  <button
                    type="button"
                    onClick={handleAddModalSubtask}
                    className="btn-secondary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                  >
                    Add
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.85rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-task-form"
                  type="submit"
                  className="btn-primary"
                >
                  {editingTaskId ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
