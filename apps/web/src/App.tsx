import { LogOut, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createProject, listProjects } from './api/projects';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { AuthPage } from './features/auth/AuthPage';
import { CreateProjectModal } from './features/projects/CreateProjectModal';
import { ProjectSidebar } from './features/projects/ProjectSidebar';
import { ReportBoard } from './features/reports/ReportBoard';
import { ThemeProvider } from './features/theme/ThemeContext';
import { ThemeToggle } from './features/theme/ThemeToggle';
import type { ProjectResponse } from './types/api';

function DashboardShell() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const items = await listProjects();
      setProjects(items);
      setSelectedProjectId((current) => {
        if (current && items.some((p) => p.id === current)) return current;
        return items[0]?.id ?? null;
      });
    } catch (err) {
      setProjectsError(err instanceof Error ? err.message : 'Failed to load projects.');
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  async function handleCreateProject(name: string, allowedOrigins: string) {
    const created = await createProject({
      name,
      allowedOrigins: allowedOrigins.trim() || undefined,
    });
    setProjects((prev) => [created, ...prev]);
    setSelectedProjectId(created.id);
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <span className="brand-dot" aria-hidden="true" />
          <strong>Pürüz</strong>
          <span className="topbar-tag">Triage Dashboard</span>
        </div>
        <div className="topbar-user">
          <span className="user-pill">
            {user?.displayName} ({user?.email})
          </span>
          <ThemeToggle />
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="workspace-layout">
        <ProjectSidebar
          projects={projects}
          selectedProjectId={selectedProjectId}
          loading={loadingProjects}
          error={projectsError}
          onSelect={setSelectedProjectId}
          onOpenCreate={() => setCreateModalOpen(true)}
          onRetry={() => void loadProjects()}
        />

        <main className="main-content">
          {selectedProject ? (
            <ReportBoard project={selectedProject} />
          ) : (
            <div className="state-box welcome-box">
              <h2>Welcome to Pürüz</h2>
              <p>
                Create a project to generate a public API key and start collecting bug reports from
                any website.
              </p>
              <button
                type="button"
                className="btn-primary welcome-cta"
                onClick={() => setCreateModalOpen(true)}
              >
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Create your first project</span>
              </button>
            </div>
          )}
        </main>
      </div>

      <CreateProjectModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-shell">
        <p className="muted-state">Restoring session...</p>
      </div>
    );
  }

  return user ? <DashboardShell /> : <AuthPage />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
