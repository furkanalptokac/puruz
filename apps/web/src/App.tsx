import { requestError, useRequestError } from './i18n/useRequestError';
import { Button, IconButton } from './components/Button';
import { useI18n } from './i18n';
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
  const { messages } = useI18n();
  const notify = useToast();
  const { user, updateUser, logout } = useAuth();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const { error: projectsError, setError: setProjectsError } = useRequestError();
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
      setProjectsError(requestError(err, 'projectsFailed'));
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
    notify('projectCreated');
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
    <div className="flex min-h-screen flex-col">
      <header className="flex h-15 items-center justify-between border-b border-line bg-surface px-5.5 max-[801px]:px-4">
        <div className="flex items-center">
          <PuruzLogo height={26} />
        </div>
        <div className="flex items-center gap-2.5">
          {user && (
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-2.25 rounded-full border border-line bg-subtle py-1 pr-3 pl-1.25 text-[13px] font-semibold text-content transition-colors hover:border-(--accent-border) hover:bg-(--accent-soft) max-[801px]:px-1"
              onClick={() => setAccountModalOpen(true)}
              aria-haspopup="dialog"
              aria-label={messages.accountSettings}
              title={messages.accountSettings}
            >
              <UserAvatar name={user.displayName} avatarUrl={user.avatarUrl} size="sm" />
              <span className="max-w-45 truncate max-[801px]:hidden">{user.displayName}</span>
            </button>
          )}
          <ThemeToggle />
          <IconButton
            danger
            onClick={() => setLogoutConfirmOpen(true)}
            aria-label={messages.signOut}
            title={messages.signOut}
          >
            <LogOut size={16} strokeWidth={2} />
          </IconButton>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-60px)] flex-1 grid-cols-[244px_minmax(0,1fr)] max-[801px]:block">
        <ProjectSidebar
          projects={projects}
          selectedProjectId={selectedProjectId}
          loading={loadingProjects}
          error={projectsError}
          onSelect={setSelectedProjectId}
          onOpenCreate={() => setCreateModalOpen(true)}
          onRetry={() => void loadProjects()}
        />

        <main className="min-w-0 px-[clamp(24px,3vw,48px)] py-7 max-[801px]:p-4">
          {selectedProject ? (
            <ReportBoard
              key={selectedProject.id}
              project={selectedProject}
              onProjectUpdated={handleProjectUpdated}
              onProjectDeleted={handleProjectDeleted}
            />
          ) : loadingProjects || projectsError ? (
            <p className="m-0 text-[13px] text-muted">{loadingProjects ? messages.loadingWorkspace : messages.projectsUnavailable}</p>
          ) : (
            <div className="mx-auto my-6 max-w-[560px] rounded-[14px] border border-line bg-surface px-6 py-[clamp(48px,10vh,112px)] text-center text-muted">
              <h2 className="m-0 mb-2 text-content">{messages.welcome}</h2>
              <p className="mx-auto my-0 max-w-[440px] text-[14px] leading-[1.55]">
                {messages.welcomeHint}
              </p>
              <Button
                className="mt-4"
                onClick={() => setCreateModalOpen(true)}
              >
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>{messages.firstProject}</span>
              </Button>
            </div>
          )}
        </main>
      </div>

      <CreateProjectModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateProject}
      />

      {user && accountModalOpen && (
        <UserSettingsModal
          key={user.id}
          user={user}
          onClose={() => setAccountModalOpen(false)}
          onUserUpdated={updateUser}
        />
      )}

      <ConfirmModal
        open={logoutConfirmOpen}
        title={messages.signOutTitle}
        description={messages.signOutHint}
        confirmLabel={messages.signOut}
        tone="danger"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
          notify('signedOut');
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}

function AppContent() {
  const { messages } = useI18n();
  const { user, loading } = useAuth();

  const [confirmation] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('confirm-email'));
  if (confirmation !== null) return <ConfirmEmailPage token={confirmation} />;

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <p className="m-0 text-[13px] text-muted">{messages.restoring}</p>
      </div>
    );
  }

  return user ? <DashboardShell /> : <AuthPage />;
}

export function App() {
  const { locale, messages } = useI18n();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = messages.dashboardTitle;
  }, [locale, messages]);

  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider><AppContent /></ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
