import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, Check, CircleDashed, ListFilter, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react'
import http, { errorMessage } from '../api/http'
import { EmptyState, ErrorState, LoadingState } from '../components/PageState'

const blankTask = { projectId: '', title: '', description: '', priority: 'Medium', status: 'Todo', dueDate: '' }
const columns = ['Todo', 'In Progress', 'Completed']

function projectIdOf(task) {
  return task.project?._id || task.project
}

function dueLabel(date) {
  if (!date) return 'No due date'
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    projectId: searchParams.get('projectId') || '',
    status: '',
    priority: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })
  const [board, setBoard] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankTask)
  const [saving, setSaving] = useState(false)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
      const { data } = await http.get('/tasks', { params: query })
      setTasks(data.tasks)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const timer = window.setTimeout(loadTasks, filters.search ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [loadTasks, filters.search])

  useEffect(() => {
    http.get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch((requestError) => setError(errorMessage(requestError)))
  }, [])

  useEffect(() => {
    const params = {}
    if (filters.search) params.search = filters.search
    if (filters.projectId) params.projectId = filters.projectId
    setSearchParams(params, { replace: true })
  }, [filters.search, filters.projectId, setSearchParams])

  function openForm(task = null) {
    setEditing(task)
    setForm(task ? {
      projectId: projectIdOf(task) || '',
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'Medium',
      status: task.status || 'Todo',
      dueDate: task.dueDate?.slice(0, 10) || '',
    } : { ...blankTask, projectId: filters.projectId || projects[0]?._id || '' })
    setFormOpen(true)
  }

  async function saveTask(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = { ...form, dueDate: form.dueDate || null }
    try {
      if (editing) await http.patch(`/tasks/${editing._id}`, payload)
      else await http.post('/tasks', payload)
      setFormOpen(false)
      await loadTasks()
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function moveTask(task, status) {
    try {
      await http.patch(`/tasks/${task._id}`, { status })
      setTasks((current) => current.map((item) => item._id === task._id ? { ...item, status } : item))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return
    try {
      await http.delete(`/tasks/${task._id}`)
      setTasks((current) => current.filter((item) => item._id !== task._id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="page-content tasks-page">
      <div className="page-heading"><div><div className="eyebrow">KEEP THE MOMENTUM</div><h1>Tasks</h1><p>Make your next move clear, then keep moving.</p></div><button className="button button-primary" onClick={() => openForm()} disabled={!projects.length}><Plus size={17} /> New task</button></div>
      <section className="task-toolbar">
        <label className="task-search"><Search size={17} /><input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Search task titles…" /></label>
        <div className="filter-controls">
          <label><span className="sr-only">Filter by project</span><select value={filters.projectId} onChange={(event) => updateFilter('projectId', event.target.value)}><option value="">All projects</option>{projects.map((project) => <option value={project._id} key={project._id}>{project.title}</option>)}</select></label>
          <label><span className="sr-only">Filter by status</span><select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}><option value="">All statuses</option>{columns.map((status) => <option key={status}>{status}</option>)}</select></label>
          <label><span className="sr-only">Filter by priority</span><select value={filters.priority} onChange={(event) => updateFilter('priority', event.target.value)}><option value="">All priorities</option>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label>
          <label className="sort-control"><SlidersHorizontal size={15} /><span className="sr-only">Sort tasks</span><select value={`${filters.sortBy}:${filters.sortOrder}`} onChange={(event) => {
            const [sortBy, sortOrder] = event.target.value.split(':')
            setFilters((current) => ({ ...current, sortBy, sortOrder }))
          }}><option value="createdAt:desc">Newest first</option><option value="createdAt:asc">Oldest first</option><option value="dueDate:asc">Due date soonest</option><option value="dueDate:desc">Due date latest</option></select></label>
        </div>
        <div className="view-switch" role="group" aria-label="Task layout"><button className={board ? 'view-active' : ''} onClick={() => setBoard(true)} aria-label="Kanban board"><ListFilter size={16} /></button><button className={!board ? 'view-active' : ''} onClick={() => setBoard(false)} aria-label="Task list"><Check size={16} /></button></div>
      </section>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading ? <LoadingState label="Loading your tasks…" /> : error && !tasks.length ? <ErrorState message={error} onRetry={loadTasks} /> : tasks.length ? (
        board ? <div className="kanban-board">{columns.map((status) => {
          const group = tasks.filter((task) => task.status === status)
          return <section className="kanban-column" key={status}><div className="kanban-heading"><span className={`kanban-dot ${status === 'Todo' ? 'dot-todo' : status === 'In Progress' ? 'dot-progress' : 'dot-done'}`} /><h2>{status === 'Todo' ? 'To do' : status}</h2><span className="kanban-count">{group.length}</span></div><div className="kanban-cards">{group.map((task) => <article className="task-card" key={task._id}><div className="task-card-top"><span className={`priority-label priority-${task.priority?.toLowerCase()}`}><i />{task.priority}</span><button className="icon-button task-menu-trigger" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task)}><Trash2 size={15} /></button></div><button className="task-card-title" onClick={() => openForm(task)}>{task.title}</button><p>{task.description || 'No description'}</p><div className="task-card-meta"><span><CalendarDays size={14} />{dueLabel(task.dueDate)}</span><span className="task-project-name">{task.project?.title || 'Project'}</span></div><div className="task-card-bottom"><span className="task-assignee"><span className="avatar avatar-tiny">Y</span>You</span><select aria-label={`Move ${task.title} to another status`} value={task.status} onChange={(event) => moveTask(task, event.target.value)}>{columns.map((item) => <option key={item}>{item}</option>)}</select></div></article>)}
            {!group.length && <div className="column-empty">Nothing here yet</div>}</div></section>
        })}</div> : <div className="panel task-table-wrap"><table className="task-table"><thead><tr><th>Task</th><th>Project</th><th>Priority</th><th>Status</th><th>Due date</th><th /></tr></thead><tbody>{tasks.map((task) => <tr key={task._id}><td><button className="table-task-title" onClick={() => openForm(task)}>{task.status === 'Completed' ? <Check size={16} /> : <CircleDashed size={16} />}{task.title}</button></td><td>{task.project?.title || 'Project'}</td><td><span className={`priority-label priority-${task.priority?.toLowerCase()}`}><i />{task.priority}</span></td><td><select className="table-status" value={task.status} onChange={(event) => moveTask(task, event.target.value)}>{columns.map((status) => <option key={status}>{status}</option>)}</select></td><td>{dueLabel(task.dueDate)}</td><td><button className="icon-button" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task)}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>
      ) : <EmptyState title={projects.length ? 'Nothing on the board yet' : 'Create a project first'} description={projects.length ? 'Add a task or adjust your filters to see matching work.' : 'Tasks belong to projects. Set up a project before adding your first task.'} action={projects.length ? <button className="button button-primary" onClick={() => openForm()}><Plus size={17} /> Add a task</button> : <Link className="button button-primary" to="/projects">Go to projects</Link>} />}
      {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-form-title"><div className="modal-heading"><div><div className="eyebrow">{editing ? 'MAKE AN UPDATE' : 'ONE STEP AT A TIME'}</div><h2 id="task-form-title">{editing ? 'Edit task' : 'Create a task'}</h2></div><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close dialog">×</button></div><form className="data-form" onSubmit={saveTask}>
        <label>Task title<input autoFocus minLength="2" maxLength="160" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="What needs to get done?" /></label>
        <label>Project<select required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}><option value="" disabled>Select a project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select></label>
        <label>Description<textarea rows="3" maxLength="2000" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add a few helpful details…" /></label>
        <div className="form-grid"><label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{columns.map((status) => <option key={status}>{status}</option>)}</select></label></div>
        <label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setFormOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create task'}</button></div>
      </form></section></div>}
    </div>
  )
}
