import { FolderKanban, Plus } from 'lucide-react';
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

function getProjectGlyph(name: string): string {
  return name.trim().slice(0, 1).toUpperCase() || 'P';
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
        <div className="sidebar-title-wrap">
          <FolderKanban size={14} strokeWidth={2} aria-hidden="true" />
          <h2>Projects</h2>
          {projects.length > 0 && <span className="sidebar-count">{projects.length}</span>}
        </div>
        <button
          type="button"
          className="btn-new-project"
          onClick={onOpenCreate}
          title="Create new project"
        >
          <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>New</span>
        </button>
      </div>

      {loading && <p className="muted-state sidebar-empty">Loading projects...</p>}

      {!loading && error && (
        <div className="sidebar-error">
          <p>{error}</p>
          <button type="button" className="btn-ghost-sm" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="sidebar-empty-card">
          <p className="muted-state">
            No projects yet. Create your first project to get a widget API key.
          </p>
        </div>
      )}

      {projects.length > 0 && (
        <select className="project-picker" aria-label="Select project"
          value={selectedProjectId ?? ''} onChange={(event) => onSelect(event.target.value)}>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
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
                <span className="project-glyph" aria-hidden="true">
                  {getProjectGlyph(project.name)}
                </span>
                <span className="project-item-text">
                  <span className="project-name">{project.name}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
