import { Plus } from 'lucide-react';
import type { ProjectResponse } from '../../types/api';

interface ProjectSidebarProps {
  projects: ProjectResponse[];
  selectedProjectId: string | null;
  loading: boolean;
  error: string | null;
  onSelect: (projectId: string) => void;
  onOpenCreate: () => void;
  onRetry: () => void;
}

export function ProjectSidebar({
  projects,
  selectedProjectId,
  loading,
  error,
  onSelect,
  onOpenCreate,
  onRetry,
}: ProjectSidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Projects</h2>
        <button type="button" className="btn-new-project" onClick={onOpenCreate}>
          <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>New</span>
        </button>
      </div>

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
