import React, { useState, useMemo } from 'react';
import { 
  Plus, Trash2, Edit3, CheckCircle2, Circle, Calendar,
  Repeat, Search, ChevronDown, ChevronRight, Sparkles, ListPlus, X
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
  tasks, onAddTask, onUpdateTask, onDeleteTask,
  onToggleTask, onToggleSubTask, onAddSubTask, onDeleteSubTask,
}) => {
  const [tabFilter, setTabFilter] = useState<TabFilter>('today');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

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
  const [quickSubtaskInput, setQuickSubtaskInput] = useState<{ [taskId: string]: string }>({});

  const todayDateStr = format(new Date(), 'yyyy-MM-dd');
  const todayStart = startOfDay(new Date());

  const todayTasks = useMemo(() => tasks.filter((t) => t.dueDate === todayDateStr), [tasks, todayDateStr]);
  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const todayTotal = todayTasks.length;
  const todayProgressPercent = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!task.title.toLowerCase().includes(q) && !task.description?.toLowerCase().includes(q)) return false;
      }
      if (selectedCategory !== 'All' && task.category !== selectedCategory) return false;
      const taskDate = parseISO(task.dueDate);
      if (tabFilter === 'today') return isToday(taskDate) || task.dueDate === todayDateStr;
      if (tabFilter === 'upcoming') return isAfter(taskDate, todayStart) && task.dueDate !== todayDateStr && !task.completed;
      if (tabFilter === 'overdue') return isBefore(taskDate, todayStart) && !task.completed;
      return true;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const prioOrder: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      if (prioOrder[a.priority] !== prioOrder[b.priority]) return prioOrder[a.priority] - prioOrder[b.priority];
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [tasks, tabFilter, selectedCategory, searchQuery, todayDateStr, todayStart]);

  const handleOpenAddModal = () => {
    setEditingTaskId(null);
    setFormTitle(''); setFormDescription(''); setFormCategory('Coding');
    setFormPriority('high'); setFormDueDate(format(new Date(), 'yyyy-MM-dd'));
    setFormDueTime(''); setFormRecurrence('none'); setFormSubtasks([]);
    setShowAddModal(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTaskId(task.id);
    setFormTitle(task.title); setFormDescription(task.description || '');
    setFormCategory(task.category); setFormPriority(task.priority);
    setFormDueDate(task.dueDate); setFormDueTime(task.dueTime || '');
    setFormRecurrence(task.recurrence); setFormSubtasks(task.subtasks || []);
    setShowAddModal(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) onUpdateTask({ ...existing, title: formTitle.trim(), description: formDescription.trim() || undefined, category: formCategory, priority: formPriority, dueDate: formDueDate, dueTime: formDueTime || undefined, recurrence: formRecurrence, subtasks: formSubtasks });
    } else {
      onAddTask({ title: formTitle.trim(), description: formDescription.trim() || undefined, category: formCategory, priority: formPriority, dueDate: formDueDate, dueTime: formDueTime || undefined, completed: false, recurrence: formRecurrence, subtasks: formSubtasks });
    }
    setShowAddModal(false);
  };

  const handleAddModalSubtask = () => {
    if (!newSubtaskInput.trim()) return;
    setFormSubtasks((prev) => [...prev, { id: 'sub-' + Date.now(), title: newSubtaskInput.trim(), completed: false }]);
    setNewSubtaskInput('');
  };

  const handleToggleTask = (taskId: string, currentlyCompleted: boolean) => {
    if (!currentlyCompleted) confetti({ particleCount: 40, spread: 55, origin: { y: 0.8 } });
    onToggleTask(taskId);
  };

  const handleQuickAddSubtask = (taskId: string) => {
    const text = quickSubtaskInput[taskId];
    if (!text?.trim()) return;
    onAddSubTask(taskId, text.trim());
    setQuickSubtaskInput((prev) => ({ ...prev, [taskId]: '' }));
  };

  const categories: (TaskCategory | 'All')[] = ['All', 'Coding', 'Study', 'Work', 'Workout', 'Spiritual', 'Personal', 'Finance'];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Daily Velocity Banner */}
      <div className="glass-card" style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ flex: '1 1 300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Daily Task Velocity
              </span>
              {todayProgressPercent === 100 && todayTotal > 0 && (
                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.55rem', borderRadius: '999px', backgroundColor: 'var(--text-primary)', color: 'var(--bg-app)' }}>
                  <Sparkles size={10} style={{ display: 'inline', marginRight: '0.2rem' }} />All Done
                </span>
              )}
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.85rem' }}>
              {todayCompleted} of {todayTotal} tasks — {todayProgressPercent}%
            </h2>
            {/* Monochrome progress bar */}
            <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-surface-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${todayProgressPercent}%`, height: '100%', backgroundColor: 'var(--text-primary)', borderRadius: '999px', transition: 'width 0.4s ease' }} />
            </div>
          </div>
          <button id="btn-add-task" onClick={handleOpenAddModal} className="btn-primary" style={{ padding: '0.7rem 1.5rem' }}>
            <Plus size={17} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'var(--bg-surface)', padding: '0.25rem', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
          {(['today', 'upcoming', 'overdue', 'all'] as TabFilter[]).map((tab) => {
            const count = tasks.filter((t) => {
              const d = parseISO(t.dueDate);
              if (tab === 'today') return isToday(d) || t.dueDate === todayDateStr;
              if (tab === 'upcoming') return isAfter(d, todayStart) && t.dueDate !== todayDateStr && !t.completed;
              if (tab === 'overdue') return isBefore(d, todayStart) && !t.completed;
              return true;
            }).length;
            const isActive = tabFilter === tab;
            return (
              <button key={tab} id={`filter-${tab}`} onClick={() => setTabFilter(tab)} style={{
                padding: '0.45rem 0.9rem', borderRadius: '9px', border: 'none',
                backgroundColor: isActive ? 'var(--text-primary)' : 'transparent',
                color: isActive ? 'var(--bg-app)' : 'var(--text-secondary)',
                fontWeight: 700, fontSize: '0.825rem', cursor: 'pointer', textTransform: 'capitalize',
                display: 'flex', alignItems: 'center', gap: '0.4rem', transition: 'all 0.15s ease',
              }}>
                <span>{tab}</span>
                <span style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem', borderRadius: '999px', backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : 'var(--bg-surface-subtle)', fontWeight: 700 }}>{count}</span>
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input id="input-task-search" type="text" placeholder="Search tasks..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ width: '100%', paddingLeft: '2.4rem' }} />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={14} /></button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: '0.3rem', overflowX: 'auto', paddingBottom: '0.15rem' }}>
        {categories.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button key={cat} onClick={() => setSelectedCategory(cat)} style={{
              padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.78rem',
              fontWeight: isActive ? 700 : 500, whiteSpace: 'nowrap', border: '1px solid',
              borderColor: isActive ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: isActive ? 'var(--text-primary)' : 'transparent',
              color: isActive ? 'var(--bg-app)' : 'var(--text-secondary)',
              cursor: 'pointer', transition: 'all 0.15s ease',
            }}>
              {cat}
            </button>
          );
        })}
      </div>

      {/* Task List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {filteredTasks.length === 0 ? (
          <div className="glass-card" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
            <CheckCircle2 size={44} style={{ margin: '0 auto 1rem auto', opacity: 0.3 }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>No tasks here</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              {tabFilter === 'today' ? "You're all caught up for today!" : 'Create a task to get started.'}
            </p>
            <button onClick={handleOpenAddModal} className="btn-primary"><Plus size={15} /><span>New Task</span></button>
          </div>
        ) : filteredTasks.map((task) => {
          const isExpanded = expandedTaskId === task.id;
          const subtaskDone = task.subtasks?.filter((s) => s.completed).length || 0;
          const subtaskTotal = task.subtasks?.length || 0;
          const isOverdue = !task.completed && isBefore(parseISO(task.dueDate), todayStart);

          // Monochrome left border: white=urgent, mid-white=high, faint=medium/low
          const priorityBorderColor = task.completed ? 'var(--border-subtle)'
            : task.priority === 'urgent' ? 'var(--text-primary)'
            : task.priority === 'high' ? 'rgba(255,255,255,0.5)'
            : task.priority === 'medium' ? 'rgba(255,255,255,0.25)'
            : 'rgba(255,255,255,0.1)';

          return (
            <div key={task.id} className="glass-card glass-card-interactive" style={{
              padding: '0.9rem 1.1rem',
              borderLeft: `3px solid ${priorityBorderColor}`,
              opacity: task.completed ? 0.6 : 1,
              borderRadius: '14px',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', flex: 1 }}>
                  <button id={`btn-toggle-task-${task.id}`} onClick={() => handleToggleTask(task.id, task.completed)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginTop: '0.1rem', color: 'var(--text-primary)' }}>
                    {task.completed ? <CheckCircle2 size={22} /> : <Circle size={22} style={{ color: 'var(--text-muted)' }} />}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontSize: '1rem', fontWeight: 700, textDecoration: task.completed ? 'line-through' : 'none', color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                        {task.title}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '999px', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {task.priority}
                      </span>
                      <span style={{ fontSize: '0.68rem', padding: '0.15rem 0.5rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {task.category}
                      </span>
                      {task.recurrence !== 'none' && (
                        <span style={{ fontSize: '0.68rem', display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                          <Repeat size={11} />{task.recurrence}
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.5 }}>{task.description}</p>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: isOverdue ? 700 : 400, color: isOverdue ? 'var(--text-primary)' : 'inherit' }}>
                        <Calendar size={13} />
                        <span>{task.dueDate === todayDateStr ? 'Today' : task.dueDate}{task.dueTime ? ` at ${task.dueTime}` : ''}</span>
                        {isOverdue && <span style={{ fontWeight: 800 }}>(Overdue)</span>}
                      </div>
                      {subtaskTotal > 0 && (
                        <button onClick={() => setExpandedTaskId(isExpanded ? null : task.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem' }}>
                          <ListPlus size={13} />
                          <span>{subtaskDone}/{subtaskTotal} subtasks</span>
                          {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                  <button onClick={() => setExpandedTaskId(isExpanded ? null : task.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', padding: '0.4rem', cursor: 'pointer', borderRadius: '7px' }}><ListPlus size={16} /></button>
                  <button onClick={() => handleOpenEditModal(task)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', padding: '0.4rem', cursor: 'pointer', borderRadius: '7px' }}><Edit3 size={16} /></button>
                  <button onClick={() => onDeleteTask(task.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', padding: '0.4rem', cursor: 'pointer', borderRadius: '7px' }}><Trash2 size={16} /></button>
                </div>
              </div>

              {isExpanded && (
                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.25rem' }}>Subtasks</div>
                  {task.subtasks?.map((sub) => (
                    <div key={sub.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.65rem', borderRadius: '9px', backgroundColor: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
                      <button onClick={() => onToggleSubTask(task.id, sub.id)} style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: '0.55rem', color: sub.completed ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: sub.completed ? 'line-through' : 'none', cursor: 'pointer', fontSize: '0.85rem', textAlign: 'left', flex: 1 }}>
                        {sub.completed ? <CheckCircle2 size={15} /> : <Circle size={15} style={{ color: 'var(--text-muted)' }} />}
                        <span>{sub.title}</span>
                      </button>
                      <button onClick={() => onDeleteSubTask(task.id, sub.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.15rem' }}><X size={13} /></button>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.25rem' }}>
                    <input type="text" placeholder="Add a subtask..." value={quickSubtaskInput[task.id] || ''} onChange={(e) => setQuickSubtaskInput({ ...quickSubtaskInput, [task.id]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAddSubtask(task.id); }} style={{ flex: 1, padding: '0.4rem 0.8rem', fontSize: '0.83rem' }} />
                    <button onClick={() => handleQuickAddSubtask(task.id)} className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.83rem' }}>Add</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', padding: '1rem' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', position: 'relative' }}>
            <button onClick={() => setShowAddModal(false)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.4rem', letterSpacing: '-0.02em' }}>
              {editingTaskId ? 'Edit Task' : 'New Task'}
            </h3>
            <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Title *</label>
                <input id="input-task-title" type="text" required placeholder="Task title..." value={formTitle} onChange={(e) => setFormTitle(e.target.value)} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Notes</label>
                <textarea placeholder="Details, links, criteria..." value={formDescription} onChange={(e) => setFormDescription(e.target.value)} rows={2} style={{ width: '100%', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.9rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Category</label>
                  <select value={formCategory} onChange={(e) => setFormCategory(e.target.value as TaskCategory)} style={{ width: '100%' }}>
                    {['Coding','Study','Work','Workout','Spiritual','Personal','Finance','Other'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Priority</label>
                  <select value={formPriority} onChange={(e) => setFormPriority(e.target.value as Priority)} style={{ width: '100%' }}>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.9rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Due Date</label>
                  <input type="date" value={formDueDate} onChange={(e) => setFormDueDate(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Time</label>
                  <input type="time" value={formDueTime} onChange={(e) => setFormDueTime(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Recurrence</label>
                  <select value={formRecurrence} onChange={(e) => setFormRecurrence(e.target.value as RecurrenceType)} style={{ width: '100%' }}>
                    <option value="none">Once</option>
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>
              {/* Subtasks */}
              <div style={{ padding: '1.1rem', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.55rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Subtasks</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.7rem' }}>
                  {formSubtasks.map((st, idx) => (
                    <div key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <span>• {st.title}</span>
                      <button type="button" onClick={() => setFormSubtasks((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={14} /></button>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <input type="text" placeholder="Add step..." value={newSubtaskInput} onChange={(e) => setNewSubtaskInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddModalSubtask(); } }} style={{ flex: 1, padding: '0.4rem 0.8rem', fontSize: '0.83rem' }} />
                  <button type="button" onClick={handleAddModalSubtask} className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.83rem' }}>Add</button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">Cancel</button>
                <button id="btn-save-task-form" type="submit" className="btn-primary">{editingTaskId ? 'Save Changes' : 'Create Task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
