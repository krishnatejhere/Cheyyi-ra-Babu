import { useMemo, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useTodos } from '../hooks/useTodos';
import { supabase } from '../lib/supabase';
import type { Todo } from '../types/todo';
import { BrandMark } from './BrandMark';

interface TodoWorkspaceProps {
  user: User;
}

type FilterTab = 'all' | 'active' | 'completed';

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getUserInitial(email?: string): string {
  if (!email) return 'U';
  return email.charAt(0).toUpperCase();
}

export function TodoWorkspace({ user }: TodoWorkspaceProps) {
  const {
    todos,
    isLoading,
    isSyncing,
    realtimeStatus,
    error,
    addTodo,
    toggleTodo,
    deleteTodo,
    refreshTodos,
    dismissError,
  } = useTodos(user.id);

  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.isCompleted).length;
    const active = total - completed;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, active, rate };
  }, [todos]);

  const filteredTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((t) => !t.isCompleted);
    if (filter === 'completed') return todos.filter((t) => t.isCompleted);
    return todos;
  }, [todos, filter]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setNewTitle('');
    void addTodo(trimmed);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setLoggingOut(false);
    }
  };

  const syncBadge = (() => {
    if (isSyncing) {
      return {
        dot: 'bg-amber-400 animate-pulse',
        text: 'SYNCING',
        style: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      };
    }
    if (realtimeStatus === 'connected') {
      return {
        dot: 'bg-emerald-400 shadow-[0_0_8px_#10B981]',
        text: 'LIVE',
        style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      };
    }
    if (realtimeStatus === 'error') {
      return {
        dot: 'bg-amber-500',
        text: 'POLLING',
        style: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      };
    }
    return {
      dot: 'bg-zinc-400 animate-pulse',
      text: 'CONNECTING',
      style: 'border-zinc-700 bg-zinc-900 text-zinc-400',
    };
  })();

  return (
    <div className="bg-fintech-grid safe-bottom safe-x relative min-h-dvh bg-[#09090B] text-zinc-100">
      {/* Ambient top glow */}
      <div
        className="pointer-events-none fixed inset-x-0 -top-36 mx-auto h-64 max-w-2xl rounded-full bg-emerald-500/8 blur-[110px]"
        aria-hidden="true"
      />

      {/* Sticky Top Header */}
      <header className="safe-top sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-zinc-50 sm:text-lg">
                  Cheyyi ra babu
                </h1>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider ${syncBadge.style}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${syncBadge.dot}`} />
                  {syncBadge.text}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* User Identity Pill */}
            <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-[#121215] py-1 pr-2.5 pl-1 sm:pr-3">
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={user.email ?? 'User avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-7 w-7 rounded-full object-cover ring-1 ring-emerald-500/40"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 font-mono text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                  {getUserInitial(user.email)}
                </div>
              )}
              <span className="hidden max-w-[160px] truncate text-xs font-medium text-zinc-300 sm:inline">
                {user.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Logout"
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-[#121215] px-3 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{loggingOut ? 'Exiting...' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto max-w-3xl px-4 pt-5 pb-12 sm:px-6">
        {/* Mobile Email Sub-strip */}
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-500 sm:hidden">
          <span className="truncate font-mono">{user.email}</span>
        </div>

        {/* Fintech Execution Metrics Card */}
        <section
          aria-label="Task summary"
          className="mb-5 rounded-2xl border border-zinc-800/90 bg-[#121215] p-4 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.8)] sm:p-5"
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <p className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">Open</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-400">
                {stats.active}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">Done</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
                {stats.completed}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
                Cleared
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-100">
                {stats.rate}%
              </p>
            </div>
          </div>

          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300 ease-out"
              style={{ width: `${stats.rate}%` }}
            />
          </div>
        </section>

        {/* Sticky Add Task Input Bar */}
        <div className="sticky top-[calc(4rem+env(safe-area-inset-top,0px)+0.5rem)] z-20 mb-5">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-[#121215]/95 p-2 shadow-[0_16px_44px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md focus-within:border-emerald-500/60 focus-within:ring-2 focus-within:ring-emerald-500/20"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add a task to execute..."
              aria-label="New task title"
              maxLength={280}
              className="min-h-[44px] min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none sm:text-base"
            />
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => void refreshTodos()}
                className="rounded-lg px-2 py-1 font-mono text-xs font-medium text-rose-200 underline-offset-2 hover:bg-rose-500/20 hover:underline"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={dismissError}
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-rose-300 hover:bg-rose-500/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Filter Controls & Manual Sync */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div
            className="inline-flex rounded-xl border border-zinc-800/90 bg-[#121215] p-1"
            role="tablist"
            aria-label="Filter tasks"
          >
            {(
              [
                { id: 'all', label: 'All', count: stats.total },
                { id: 'active', label: 'Active', count: stats.active },
                { id: 'completed', label: 'Done', count: stats.completed },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
                  filter === tab.id
                    ? 'bg-zinc-800 text-zinc-50'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void refreshTodos()}
            disabled={isSyncing}
            aria-label="Refresh tasks"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#121215] px-3 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-amber-400' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>

        {/* Interactive Task List */}
        {isLoading ? (
          <div className="space-y-2.5" aria-label="Loading tasks">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[68px] animate-pulse rounded-2xl border border-zinc-800/70 bg-[#121215]"
              />
            ))}
          </div>
        ) : filteredTodos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-[#121215]/60 px-6 py-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-zinc-200">
              {filter === 'all'
                ? 'Your execution ledger is clear.'
                : filter === 'active'
                  ? 'No active tasks remaining.'
                  : 'No completed tasks yet.'}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {filter === 'all'
                ? 'Type a task above and press Add to get started.'
                : 'Switch tabs or add a new task above.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label="Task list">
            {filteredTodos.map((todo: Todo) => {
              const isTemp = todo.id.startsWith('temp-');
              return (
                <li
                  key={todo.id}
                  className={`group flex items-center gap-2 rounded-2xl border p-2 pr-2.5 transition-all ${
                    todo.isCompleted
                      ? 'border-zinc-800/60 bg-[#121215]/65'
                      : 'border-zinc-800/90 bg-[#121215] hover:border-zinc-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void toggleTodo(todo)}
                    disabled={isTemp}
                    aria-pressed={todo.isCompleted}
                    aria-label={
                      todo.isCompleted
                        ? `Mark "${todo.title}" as incomplete`
                        : `Mark "${todo.title}" as complete`
                    }
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3.5 rounded-xl px-2.5 py-2 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-500/35 disabled:cursor-wait"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                        todo.isCompleted
                          ? 'border-emerald-500 bg-emerald-500 text-zinc-950 shadow-[0_0_14px_-3px_rgba(16,185,129,0.7)]'
                          : 'border-zinc-600 bg-zinc-950 group-hover:border-emerald-400/80'
                      }`}
                    >
                      {todo.isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`break-words text-sm leading-snug font-medium transition-colors sm:text-[15px] ${
                          todo.isCompleted
                            ? 'text-zinc-500 line-through decoration-zinc-600'
                            : 'text-zinc-100'
                        }`}
                      >
                        {todo.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-[11px] text-zinc-500">
                          {formatTimestamp(todo.createdAt)}
                        </span>
                        {isTemp && (
                          <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-400">
                            saving...
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void deleteTodo(todo)}
                    aria-label={`Delete "${todo.title}"`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition hover:bg-rose-500/12 hover:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40 active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
