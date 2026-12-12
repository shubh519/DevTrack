import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, CheckCircle2, CircleDashed, Clock3, Plus, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import http, { errorMessage } from '../api/http'
import { EmptyState, ErrorState, LoadingState } from '../components/PageState'

const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  : 'No due date'

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchDashboard = useCallback(async () => {
    const { data: result } = await http.get('/dashboard')
    return result
  }, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetchDashboard())
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [fetchDashboard])

  useEffect(() => {
    let active = true
    fetchDashboard()
      .then((result) => { if (active) setData(result) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchDashboard])

  if (loading) return <LoadingState label="Loading your dashboard…" />
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />
  if (!data) return null

  const cards = [
    { label: 'Total projects', value: data.projectCount, icon: BriefcaseBusiness, tone: 'violet', detail: 'Across your workspace', change: 'Active overview' },
    { label: 'Total tasks', value: data.taskCount, icon: CircleDashed, tone: 'blue', detail: `${data.pendingTasks} still to do`, change: 'Task volume' },
    { label: 'Completed', value: data.completedTasks, icon: CheckCircle2, tone: 'green', detail: 'Tasks finished', change: data.taskCount ? `${Math.round((data.completedTasks / data.taskCount) * 100)}% of all tasks` : 'No tasks yet' },
    { label: 'Overdue', value: data.overdueTasks, icon: Clock3, tone: 'orange', detail: 'Needs your attention', change: data.overdueTasks ? 'Review due dates' : 'You’re all caught up' },
  ]
  const statusItems = [
    { name: 'Todo', label: 'To do', color: 'status-todo', value: data.taskStatusOverview?.Todo || 0 },
    { name: 'In Progress', label: 'In progress', color: 'status-progress', value: data.taskStatusOverview?.['In Progress'] || 0 },
    { name: 'Completed', label: 'Completed', color: 'status-completed', value: data.taskStatusOverview?.Completed || 0 },
  ]
  const maxStatus = Math.max(...statusItems.map((item) => item.value), 1)

  return (
    <div className="page-content dashboard-page">
      <div className="page-heading">
        <div><div className="eyebrow">YOUR WORKSPACE</div><h1>Good work starts here.</h1><p>Here’s what’s happening across your projects today.</p></div>
        <Link className="button button-primary" to="/tasks"><Plus size={17} /> New task</Link>
      </div>
      <section className="stats-grid" aria-label="Workspace statistics">
        {cards.map(({ label, value, icon: Icon, tone, detail, change }) => (
          <article className="stat-card" key={label}>
            <div className="stat-card-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={18} /></span></div>
            <div className="stat-value">{value}</div>
            <div className="stat-foot"><span>{detail}</span><span className="stat-change">{change}</span></div>
          </article>
        ))}
      </section>
      <div className="dashboard-grid">
        <section className="panel status-panel">
          <div className="section-heading"><div><h2>Task status</h2><p>A quick look at your workload</p></div><Link className="text-link" to="/tasks">View tasks <ArrowRight size={15} /></Link></div>
          <div className="status-chart">
            <div className="status-bars">{statusItems.map((item) => <div className="status-bar-column" key={item.name}><div className="status-bar-track"><div className={`status-bar ${item.color}`} style={{ height: `${Math.max((item.value / maxStatus) * 100, item.value ? 8 : 0)}%` }} /></div><strong>{item.value}</strong><span>{item.label}</span></div>)}</div>
            <div className="status-legend">{statusItems.map((item) => <span key={item.name}><i className={item.color} />{item.label}</span>)}</div>
          </div>
        </section>
        <section className="panel focus-panel">
          <div className="focus-decoration"><TrendingUp size={22} /></div><div className="eyebrow">STAY IN FLOW</div><h2>Make today count.</h2><p>Break your plans into small tasks and keep your progress visible.</p><Link className="button button-soft" to="/tasks">Open task board <ArrowRight size={15} /></Link>
        </section>
      </div>
      <div className="dashboard-grid lower-grid">
        <section className="panel">
          <div className="section-heading"><div><h2>Recent projects</h2><p>Your latest workspace activity</p></div><Link className="text-link" to="/projects">All projects <ArrowRight size={15} /></Link></div>
          {data.recentProjects?.length ? <div className="recent-list">{data.recentProjects.map((project) => <Link className="recent-row" key={project._id} to={`/projects/${project._id}`}><span className="project-avatar">{project.title?.slice(0, 1).toUpperCase()}</span><span className="recent-main"><strong>{project.title}</strong><small>Updated {dateLabel(project.updatedAt)}</small></span><span className={`badge ${project.status === 'Completed' ? 'badge-green' : 'badge-violet'}`}>{project.status}</span><ArrowRight className="recent-arrow" size={16} /></Link>)}</div> : <EmptyState title="No projects yet" description="Create your first project to organize your work." action={<Link className="text-link" to="/projects">Create a project <ArrowRight size={15} /></Link>} />}
        </section>
        <section className="panel">
          <div className="section-heading"><div><h2>Recent tasks</h2><p>What you’ve been working on</p></div><Link className="text-link" to="/tasks">All tasks <ArrowRight size={15} /></Link></div>
          {data.recentTasks?.length ? <div className="recent-list">{data.recentTasks.map((task) => <div className="recent-row task-row" key={task._id}><span className={`task-check ${task.status === 'Completed' ? 'task-check-done' : ''}`}>{task.status === 'Completed' ? <CheckCircle2 size={17} /> : <CircleDashed size={17} />}</span><span className="recent-main"><strong>{task.title}</strong><small>{task.project?.title || 'Project'} · Due {dateLabel(task.dueDate)}</small></span><span className={`priority-dot priority-${task.priority?.toLowerCase()}`} title={`${task.priority} priority`} /><span className={`badge ${task.status === 'Completed' ? 'badge-green' : task.status === 'In Progress' ? 'badge-blue' : 'badge-gray'}`}>{task.status}</span></div>)}</div> : <EmptyState title="Your task list is clear" description="Add a task to get your next step on the board." action={<Link className="text-link" to="/tasks">Create a task <ArrowRight size={15} /></Link>} />}
        </section>
      </div>
    </div>
  )
}
