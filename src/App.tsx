import { useState, useEffect } from 'react';
import './App.css';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  tags: string[];
  createdAt: string;
}

interface Column {
  id: string;
  title: string;
  tasks: Task[];
}

const PRIORITY_COLORS = {
  low: '#4ecdc4',
  medium: '#ffeaa7',
  high: '#ff6b6b',
};

const TAG_COLORS = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#fd79a8', '#a29bfe'];

function App() {
  const [columns, setColumns] = useState<Column[]>([
    { id: 'todo', title: '📝 待办', tasks: [] },
    { id: 'inprogress', title: '🚀 进行中', tasks: [] },
    { id: 'review', title: '👀 审核中', tasks: [] },
    { id: 'done', title: '✅ 已完成', tasks: [] },
  ]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [activeColumn, setActiveColumn] = useState('todo');
  const [newTask, setNewTask] = useState<{ title: string; description: string; priority: 'low' | 'medium' | 'high'; tags: string }>({ title: '', description: '', priority: 'medium', tags: '' });
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [draggedFrom, setDraggedFrom] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('kanban');
    if (saved) {
      setColumns(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('kanban', JSON.stringify(columns));
  }, [columns]);

  const addTask = () => {
    if (!newTask.title.trim()) return;

    const task: Task = {
      id: Date.now().toString(),
      title: newTask.title.trim(),
      description: newTask.description.trim(),
      priority: newTask.priority,
      tags: newTask.tags.split(',').map(t => t.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };

    setColumns(columns.map(col => 
      col.id === activeColumn 
        ? { ...col, tasks: [...col.tasks, task] }
        : col
    ));

    setNewTask({ title: '', description: '', priority: 'medium', tags: '' });
    setShowAddTask(false);
  };

  const deleteTask = (columnId: string, taskId: string) => {
    if (confirm('确定要删除这个任务吗？')) {
      setColumns(columns.map(col => 
        col.id === columnId 
          ? { ...col, tasks: col.tasks.filter(t => t.id !== taskId) }
          : col
      ));
    }
  };

  const handleDragStart = (task: Task, columnId: string) => {
    setDraggedTask(task);
    setDraggedFrom(columnId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    if (!draggedTask || !draggedFrom || draggedFrom === targetColumnId) return;

    setColumns(columns.map(col => {
      if (col.id === draggedFrom) {
        return { ...col, tasks: col.tasks.filter(t => t.id !== draggedTask.id) };
      }
      if (col.id === targetColumnId) {
        return { ...col, tasks: [...col.tasks, draggedTask] };
      }
      return col;
    }));

    setDraggedTask(null);
    setDraggedFrom('');
  };

  const getFilteredTasks = (tasks: Task[]) => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          task.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
      return matchesSearch && matchesPriority;
    });
  };

  const getTotalTasks = () => columns.reduce((sum, col) => sum + col.tasks.length, 0);
  const getCompletedTasks = () => columns.find(c => c.id === 'done')?.tasks.length || 0;

  return (
    <div className="app">
      <header className="header">
        <h1>📋 看板管理</h1>
        <p className="subtitle">高效管理您的任务和项目</p>
      </header>

      <div className="toolbar">
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 搜索任务..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-box">
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="all">所有优先级</option>
            <option value="high">🔴 高优先级</option>
            <option value="medium">🟡 中优先级</option>
            <option value="low">🟢 低优先级</option>
          </select>
        </div>
        <div className="stats">
          <span>📊 总任务: {getTotalTasks()}</span>
          <span>✅ 已完成: {getCompletedTasks()}</span>
        </div>
      </div>

      <main className="board">
        {columns.map(column => (
          <div
            key={column.id}
            className="column"
            onDragOver={handleDragOver}
            onDrop={e => handleDrop(e, column.id)}
          >
            <div className="column-header">
              <h3>{column.title}</h3>
              <span className="task-count">{getFilteredTasks(column.tasks).length}</span>
            </div>
            
            <div className="task-list">
              {getFilteredTasks(column.tasks).map(task => (
                <div
                  key={task.id}
                  className="task-card"
                  draggable
                  onDragStart={() => handleDragStart(task, column.id)}
                >
                  <div className="task-header">
                    <span 
                      className="priority-badge"
                      style={{ backgroundColor: PRIORITY_COLORS[task.priority] }}
                    >
                      {task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢'}
                    </span>
                    <button 
                      className="delete-btn"
                      onClick={() => deleteTask(column.id, task.id)}
                    >
                      ×
                    </button>
                  </div>
                  
                  <h4 className="task-title">{task.title}</h4>
                  {task.description && (
                    <p className="task-description">{task.description}</p>
                  )}
                  
                  {task.tags.length > 0 && (
                    <div className="task-tags">
                      {task.tags.map((tag, i) => (
                        <span 
                          key={i} 
                          className="tag"
                          style={{ backgroundColor: TAG_COLORS[i % TAG_COLORS.length] }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <div className="task-footer">
                    <span className="task-date">
                      {new Date(task.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>
                </div>
              ))}
              
              <button 
                className="add-task-btn"
                onClick={() => {
                  setActiveColumn(column.id);
                  setShowAddTask(true);
                }}
              >
                + 添加任务
              </button>
            </div>
          </div>
        ))}
      </main>

      {/* Add Task Modal */}
      {showAddTask && (
        <div className="modal-overlay" onClick={() => setShowAddTask(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>添加新任务</h3>
            
            <input
              type="text"
              placeholder="任务标题 *"
              value={newTask.title}
              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
              autoFocus
            />
            
            <textarea
              placeholder="任务描述"
              value={newTask.description}
              onChange={e => setNewTask({ ...newTask, description: e.target.value })}
              rows={3}
            />
            
            <div className="form-row">
              <label>优先级:</label>
              <select 
                value={newTask.priority}
                onChange={e => setNewTask({ ...newTask, priority: e.target.value as 'low' | 'medium' | 'high' })}
              >
                <option value="low">🟢 低</option>
                <option value="medium">🟡 中</option>
                <option value="high">🔴 高</option>
              </select>
            </div>
            
            <input
              type="text"
              placeholder="标签 (用逗号分隔)"
              value={newTask.tags}
              onChange={e => setNewTask({ ...newTask, tags: e.target.value })}
            />
            
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowAddTask(false)}>
                取消
              </button>
              <button className="confirm-btn" onClick={addTask}>
                添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
