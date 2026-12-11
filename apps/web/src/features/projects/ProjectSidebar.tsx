import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/client';
import type { ProjectResponse } from '../../types/api';

interface ProjectSidebarProps {
  projects: ProjectResponse[];
  selectedProjectId: string | null;
  loading: boolean;
  error: string | null;
  onSelect: (projectId: string) => void;
  onCreate: (name: string, allowedOrigins: string) => Promise<void>;
  onRetry: () => void;
}

export function ProjectSidebar({
  projects,
  selectedProjectId,
  loading,
  error,
  onSelect,
  onCreate,
  onRetry,
}: ProjectSidebarProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [allowedOrigins, setAllowedOrigins] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await onCreate(name, allowedOrigins);
      setName('');
      setAllowedOrigins('');
      setShowForm(false);
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = Object.values(err.fieldErrors)[0];
        setFormError(firstField ?? err.message);
      } else if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError('Could not create project.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Projects</h2>
        <button
          type="button"
          className="btn-ghost-sm"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError(null);
          }}
        >
          {showForm ? 'Cancel' : '+ New'}
        </button>
      </div>

      {showForm && (
        <form className="new-project-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Project name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Storefront Web"
              required
            />
          </label>
          <label className="field">
            <span>Allowed origins (optional)</span>
            <input
              type="text"
              value={allowedOrigins}
              onChange={(e) => setAllowedOrigins(e.target.value)}
              placeholder="https://example.com"
            />
          </label>
          {formError && <p className="field-error">{formError}</p>}
          <button type="submit" className="btn-primary btn-sm" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create project'}
          </button>
        </form>
      )}

      {loading && <p className="muted-state">Loading projects...</p>}

      {!loading && error && (
        <div className="sidebar-error">
          <p>{error}</p>
          <button type="button" className="btn-ghost-sm" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <p className="muted-state">
          No projects yet. Create your first project to get a widget API key.
        </p>
      )}

      <ul className="project-list">
        {projects.map((project) => {
          const isActive = project.id === selectedProjectId;
          return (
            <li key={project.id}>
              <button
                type="button"
                className={isActive ? 'project-item active' : 'project-item'}
                onClick={() => onSelect(project.id)}
              >
                <span className="project-name">{project.name}</span>
                <span className="project-key-preview">{project.publicKey.slice(0, 14)}…</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
