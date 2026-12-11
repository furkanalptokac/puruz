import { useCallback, useEffect, useState } from 'react';
import { createProject, listProjects } from './api/projects';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { AuthPage } from './features/auth/AuthPage';
import { ProjectSidebar } from './features/projects/ProjectSidebar';
import { ReportBoard } from './features/reports/ReportBoard';
import type { ProjectResponse } from './types/api';

function DashboardShell() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);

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
          <span className="user-pill">{user?.displayName} ({user?.email})</span>
          <button type="button" className="btn-ghost-sm" onClick={logout}>
            Sign out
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
          onCreate={handleCreateProject}
          onRetry={() => void loadProjects()}
        />

        <main className="main-content">
          {selectedProject ? (
            <ReportBoard project={selectedProject} />
          ) : (
            <div className="state-box">
              <h2>Welcome to Pürüz</h2>
              <p>
                Create a project in the left sidebar to generate a public API key and start
                collecting bug reports from any website.
              </p>
            </div>
          )}
        </main>
      </div>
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
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
