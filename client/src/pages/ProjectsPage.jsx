import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, CalendarDays, FolderPlus, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import http, { errorMessage } from '../api/http'
import { EmptyState, ErrorState, LoadingState } from '../components/PageState'

const blankProject = { title: '', description: '', status: 'Planned', startDate: '', endDate: '' }

function projectDate(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set'
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankProject)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [menuId, setMenuId] = useState('')

  const fetchProjects = useCallback(async () => {
      const { data } = await http.get('/projects')
      return data.projects
  }, [])

  const loadProjects = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setProjects(await fetchProjects())
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [fetchProjects])

  useEffect(() => {
    let active = true
    fetchProjects()
      .then((items) => { if (active) setProjects(items) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchProjects])

  function openForm(project = null) {
    setEditing(project)
    setError('')
    setForm(project ? {
      title: project.title || '',
      description: project.description || '',
      status: project.status || 'Planned',
      startDate: project.startDate?.slice(0, 10) || '',
      endDate: project.endDate?.slice(0, 10) || '',
    } : { ...blankProject })
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditing(null)
    setForm({ ...blankProject })
    setError('')
  }

  async function saveProject(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      ...form,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    }
    try {
      if (editing) await http.patch(`/projects/${editing._id}`, payload)
      else await http.post('/projects', payload)
      setFormOpen(false)
      setEditing(null)
      setForm({ ...blankProject })
      await loadProjects()
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject(project) {
    if (!window.confirm(`Delete "${project.title}" and all tasks inside it? This cannot be undone.`)) return
    try {
      await http.delete(`/projects/${project._id}`)
      setProjects((current) => current.filter((item) => item._id !== project._id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  return (
    <div className="page-content">
      <div className="page-heading"><div><div className="eyebrow">PLAN AND ORGANIZE</div><h1>Projects</h1><p>Keep all your work organized in one place.</p></div><button className="button button-primary" onClick={() => openForm()}><Plus size={17} /> New project</button></div>
      <div className="project-summary"><span><BriefcaseBusiness size={17} /> <strong>{projects.length}</strong> {projects.length === 1 ? 'project' : 'projects'} in your workspace</span><span className="summary-dot" /><span>Make progress one project at a time</span></div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading ? <LoadingState label="Loading projects…" /> : error && !projects.length ? <ErrorState message={error} onRetry={loadProjects} /> : projects.length ? (
        <div className="projects-grid">{projects.map((project, index) => (
          <article className="project-card" key={project._id}>
            <div className="project-card-top"><span className={`project-card-icon project-color-${index % 4}`}><BriefcaseBusiness size={20} /></span><div className="card-menu-wrap"><button className="icon-button subtle-icon" aria-label={`Project options for ${project.title}`} onClick={() => setMenuId(menuId === project._id ? '' : project._id)}><MoreHorizontal size={19} /></button>{menuId === project._id && <div className="card-menu"><button onClick={() => { openForm(project); setMenuId('') }}><Pencil size={14} /> Edit project</button><button className="danger-action" onClick={() => { setMenuId(''); deleteProject(project) }}><Trash2 size={14} /> Delete project</button></div>}</div></div>
            <div className="project-card-title"><Link to={`/projects/${project._id}`}>{project.title}</Link><span className={`badge ${project.status === 'Completed' ? 'badge-green' : project.status === 'In Progress' ? 'badge-blue' : 'badge-violet'}`}>{project.status}</span></div>
            <p className="project-description">{project.description || 'Add a short description to give this project more context.'}</p>
            <div className="project-dates"><span><CalendarDays size={15} /> Starts <strong>{projectDate(project.startDate)}</strong></span><span>Due <strong>{projectDate(project.endDate)}</strong></span></div>
            <Link className="project-card-link" to={`/projects/${project._id}`}>Open project <ArrowRight size={15} /></Link>
          </article>
        ))}</div>
      ) : <EmptyState title="A fresh start" description="Create a project to bring tasks, goals, and due dates together." action={<button className="button button-primary" onClick={() => openForm()}><FolderPlus size={17} /> Create your first project</button>} />}
      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm() }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="project-form-title">
            <div className="modal-heading"><div><div className="eyebrow">{editing ? 'UPDATE WORKSPACE' : 'GET ORGANIZED'}</div><h2 id="project-form-title">{editing ? 'Edit project' : 'Create a project'}</h2></div><button className="icon-button" onClick={closeForm} aria-label="Close dialog" disabled={saving}>×</button></div>
            <form className="data-form" onSubmit={saveProject}>
              <label>Project name<input autoFocus minLength="2" maxLength="120" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Website redesign" /></label>
              <label>Description<textarea rows="3" maxLength="2000" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What are you working towards?" /></label>
              <div className="form-grid"><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>Planned</option><option>In Progress</option><option>Completed</option></select></label><label>Start date<input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></label></div>
              <label>Target date<input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></label>
              {error && <div className="alert alert-error" role="alert">{error}</div>}
              <div className="modal-actions"><button type="button" className="button button-outline" onClick={closeForm} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create project'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
