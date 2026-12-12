import { ConfirmEmailPage } from './features/account/ConfirmEmailPage';
import { ToastProvider, useToast } from './components/Toast';
import { LogOut, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createProject, listProjects } from './api/projects';
import { ConfirmModal } from './components/ConfirmModal';
import { PuruzLogo } from './components/PuruzLogo';
import { UserAvatar } from './components/UserAvatar';
import { UserSettingsModal } from './features/account/UserSettingsModal';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { AuthPage } from './features/auth/AuthPage';
import { CreateProjectModal } from './features/projects/CreateProjectModal';
import { ProjectSidebar } from './features/projects/ProjectSidebar';
import { ReportBoard } from './features/reports/ReportBoard';
import { ThemeProvider } from './features/theme/ThemeContext';
import { ThemeToggle } from './features/theme/ThemeToggle';
import type { ProjectResponse } from './types/api';

function DashboardShell() {
  const notify = useToast();
  const { user, updateUser, logout } = useAuth();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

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
    notify('Project created.');
  }

  function handleProjectUpdated(updated: ProjectResponse) {
    setProjects((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  function handleProjectDeleted(projectId: string) {
    setProjects((prev) => {
      const remaining = prev.filter((item) => item.id !== projectId);
      setSelectedProjectId((current) =>
        current === projectId ? (remaining[0]?.id ?? null) : current
      );
      return remaining;
    });
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <PuruzLogo height={26} />
        </div>
        <div className="topbar-user">
          {user && (
            <button
              type="button"
              className="profile-trigger"
              onClick={() => setAccountModalOpen(true)}
              title="Account settings"
            >
              <UserAvatar name={user.displayName} avatarUrl={user.avatarUrl} size="sm" />
              <span className="profile-trigger-name">{user.displayName}</span>
            </button>
          )}
          <ThemeToggle />
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => setLogoutConfirmOpen(true)}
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
            <ReportBoard
              key={selectedProject.id}
              project={selectedProject}
              onProjectUpdated={handleProjectUpdated}
              onProjectDeleted={handleProjectDeleted}
            />
          ) : loadingProjects || projectsError ? (
            <p className="muted-state">{loadingProjects ? 'Loading workspace…' : 'Projects are unavailable. Retry from the project menu.'}</p>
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

      {user && (
        <UserSettingsModal
          open={accountModalOpen}
          user={user}
          onClose={() => setAccountModalOpen(false)}
          onUserUpdated={updateUser}
        />
      )}

      <ConfirmModal
        open={logoutConfirmOpen}
        title="Sign out of Pürüz?"
        description="You will need to enter your email and password again to access your projects."
        confirmLabel="Sign out"
        tone="danger"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
          notify('Signed out.');
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  const [confirmation] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('confirm-email'));
  if (confirmation !== null) return <ConfirmEmailPage token={confirmation} />;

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
        <ToastProvider><AppContent /></ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
