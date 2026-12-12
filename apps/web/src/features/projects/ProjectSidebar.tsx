import { Select } from '../../components/Fields';
import { Button } from '../../components/Button';
import { useI18n } from '../../i18n';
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
  const { messages, number } = useI18n();
  return (
    <aside className="flex flex-col gap-3.5 border-r border-line bg-navigation px-4 py-6 max-[801px]:border-r-0 max-[801px]:border-b max-[801px]:px-4 max-[801px]:py-3">
      <div className="group flex items-center justify-between gap-3 px-1 max-[801px]:px-0">
        <div className="flex items-center gap-1.75 text-muted max-[801px]:group-has-[select]:hidden">
          <FolderKanban size={14} strokeWidth={2} aria-hidden="true" />
          <h2 className="m-0 text-[12px] tracking-[.06em] uppercase">{messages.projects}</h2>
          {projects.length > 0 && <span className="rounded-full border border-line bg-subtle px-1.5 py-px text-[11px] font-bold text-muted">{number.format(projects.length)}</span>}
        </div>
        {projects.length > 0 && (
          <Select className="min-[801px]:hidden flex-1" aria-label={messages.selectProject}
            value={selectedProjectId ?? ''} onChange={(event) => onSelect(event.target.value)}>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </Select>
        )}
        <Button
          variant="accent" small
          onClick={onOpenCreate}
          aria-label={messages.newProject} title={messages.newProject}
        >
          <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>{messages.newItem}</span>
        </Button>
      </div>

      {loading && <p className="m-0 text-[13px] text-muted">{messages.loadingProjects}</p>}

      {!loading && error && (
        <div className="m-0 text-[13px] text-muted">
          <p>{error}</p>
          <Button variant="ghost" small onClick={onRetry}>
            {messages.retry}
          </Button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="rounded-[10px] border border-dashed border-line bg-subtle p-3.5 max-[801px]:hidden">
          <p className="m-0 text-[13px] text-muted">
            {messages.noProjects}
          </p>
        </div>
      )}

      <ul className="m-0 flex list-none flex-col gap-1 p-0 max-[801px]:hidden">
        {projects.map((project) => {
          const isActive = project.id === selectedProjectId;
          return (
            <li key={project.id}>
              <button
                type="button"
                aria-current={isActive || undefined}
                className="group relative flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-transparent bg-transparent px-2.5 py-2.25 text-left transition-colors hover:bg-subtle aria-current:border-line aria-current:bg-(--selection)"
                onClick={() => onSelect(project.id)}
              >
                {isActive && <span aria-hidden="true" className="absolute inset-y-2 -left-px w-0.75 rounded-r-[3px] bg-link" />}
                <span className="grid size-7.5 shrink-0 place-items-center rounded-lg border border-line bg-subtle text-[12px] font-bold text-muted transition-colors group-aria-current:bg-surface group-aria-current:text-link" aria-hidden="true">
                  {getProjectGlyph(project.name)}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13.5px] font-semibold text-content">{project.name}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
