import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, CheckCircle2, CircleDashed, Clock3 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import http, { errorMessage } from '../api/http'
import { EmptyState, ErrorState, LoadingState } from '../components/PageState'

const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
  : 'Not set'

export default function ProjectDetailPage() {
  const { id } = useParams()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchProject = useCallback(async () => {
    const [projectResult, taskResult] = await Promise.all([
      http.get(`/projects/${id}`),
      http.get('/tasks', { params: { projectId: id } }),
    ])
    return { project: projectResult.data.project, tasks: taskResult.data.tasks }
  }, [id])

  const loadProject = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchProject()
      setProject(result.project)
      setTasks(result.tasks)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [fetchProject])

  useEffect(() => {
    let active = true
    fetchProject()
      .then((result) => {
        if (active) {
          setProject(result.project)
          setTasks(result.tasks)
        }
      })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchProject])

  if (loading) return <LoadingState label="Loading project…" />
  if (error) return <div className="page-content"><ErrorState message={error} onRetry={loadProject} /></div>
  if (!project) return null

  const completed = tasks.filter((task) => task.status === 'Completed').length
  return (
    <div className="page-content">
      <Link to="/projects" className="back-link"><ArrowLeft size={16} /> All projects</Link>
      <section className="project-detail-hero"><div className="project-detail-icon"><Clock3 size={22} /></div><div className="project-detail-copy"><span className={`badge ${project.status === 'Completed' ? 'badge-green' : project.status === 'In Progress' ? 'badge-blue' : 'badge-violet'}`}>{project.status}</span><h1>{project.title}</h1><p>{project.description || 'No project description yet.'}</p><div className="project-detail-dates"><span><CalendarDays size={15} /> Started {dateLabel(project.startDate)}</span><span><CalendarDays size={15} /> Target {dateLabel(project.endDate)}</span></div></div><div className="project-progress"><strong>{tasks.length ? Math.round((completed / tasks.length) * 100) : 0}%</strong><span>complete</span><div className="progress-line"><i style={{ width: `${tasks.length ? (completed / tasks.length) * 100 : 0}%` }} /></div><small>{completed} of {tasks.length} tasks done</small></div></section>
      <div className="section-heading detail-task-heading"><div><h2>Project tasks</h2><p>Tasks assigned to this project</p></div><Link className="button button-primary button-small" to={`/tasks?projectId=${id}`}><CircleDashed size={15} /> Manage tasks</Link></div>
      {tasks.length ? <div className="panel detail-task-list">{tasks.map((task) => <div className="recent-row" key={task._id}><span className={`task-check ${task.status === 'Completed' ? 'task-check-done' : ''}`}>{task.status === 'Completed' ? <CheckCircle2 size={17} /> : <CircleDashed size={17} />}</span><span className="recent-main"><strong>{task.title}</strong><small>Due {dateLabel(task.dueDate)}</small></span><span className={`priority-label priority-${task.priority?.toLowerCase()}`}><i />{task.priority}</span><span className={`badge ${task.status === 'Completed' ? 'badge-green' : task.status === 'In Progress' ? 'badge-blue' : 'badge-gray'}`}>{task.status}</span></div>)}</div> : <EmptyState title="No tasks in this project" description="Add tasks to break this project into clear next steps." action={<Link className="button button-primary" to={`/tasks?projectId=${id}`}>Add project tasks</Link>} />}
    </div>
  )
}
