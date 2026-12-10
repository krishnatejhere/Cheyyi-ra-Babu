import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, todoApi } from '../lib/api';
import { supabase } from '../lib/supabase';
import { mapTodoRowToTodo, type Todo, type TodoRow } from '../types/todo';

export type RealtimeStatus = 'connecting' | 'connected' | 'error';

function sortByCreatedDesc(items: Todo[]): Todo[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function useTodos(userId: string) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting');
  const [error, setError] = useState<string | null>(null);

  const lastFetchAtRef = useRef<number>(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchTodos = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (silent) {
      setIsSyncing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const remoteTodos = await todoApi.getAll();
      if (!isMountedRef.current) return;

      lastFetchAtRef.current = Date.now();
      setError(null);
      setTodos((prev) => {
        // Preserve any optimistic in-flight items that do not have a server ID yet
        const pendingOptimistic = prev.filter((item) => item.id.startsWith('temp-'));
        const merged = [...pendingOptimistic, ...remoteTodos];
        const seen = new Set<string>();
        const deduped = merged.filter((item) => {
          if (seen.has(item.id)) return false;
          seen.add(item.id);
          return true;
        });
        return sortByCreatedDesc(deduped);
      });
    } catch (err) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach your Spring Boot API. Check that localhost:8080 is running.';
      setError(message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsSyncing(false);
      }
    }
  }, []);

  // Initial load
  useEffect(() => {
    void fetchTodos({ silent: false });
  }, [fetchTodos, userId]);

  // Supabase Realtime postgres_changes subscription
  useEffect(() => {
    setRealtimeStatus('connecting');

    const channel = supabase
      .channel(`todos-sync-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'todos',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = mapTodoRowToTodo(payload.new as TodoRow);
          setTodos((prev) => {
            if (prev.some((item) => item.id === incoming.id)) {
              return prev.map((item) => (item.id === incoming.id ? incoming : item));
            }

            // Reconcile an optimistic temp item if Realtime arrives before POST returns
            const tempIndex = prev.findIndex(
              (item) => item.id.startsWith('temp-') && item.title === incoming.title
            );
            if (tempIndex !== -1) {
              const next = [...prev];
              next[tempIndex] = incoming;
              return sortByCreatedDesc(next);
            }

            return sortByCreatedDesc([incoming, ...prev]);
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'todos',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = mapTodoRowToTodo(payload.new as TodoRow);
          setTodos((prev) => {
            const exists = prev.some((item) => item.id === updated.id);
            if (!exists) {
              return sortByCreatedDesc([updated, ...prev]);
            }
            return prev.map((item) => (item.id === updated.id ? updated : item));
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'todos',
        },
        (payload) => {
          const deletedId = (payload.old as { id?: string } | null)?.id;
          if (!deletedId) return;
          setTodos((prev) => prev.filter((item) => item.id !== deletedId));
        }
      )
      .subscribe((status) => {
        if (!isMountedRef.current) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('error');
        } else if (status === 'CLOSED') {
          setRealtimeStatus('connecting');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  // Refetch on window focus, tab visibility restore, or network reconnect
  useEffect(() => {
    const maybeRefetch = () => {
      if (Date.now() - lastFetchAtRef.current < 1500) return;
      void fetchTodos({ silent: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        maybeRefetch();
      }
    };

    window.addEventListener('focus', maybeRefetch);
    window.addEventListener('online', maybeRefetch);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', maybeRefetch);
      window.removeEventListener('online', maybeRefetch);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchTodos]);

  const addTodo = useCallback(
    async (rawTitle: string) => {
      const title = rawTitle.trim();
      if (!title) return;

      const tempId = `temp-${crypto.randomUUID()}`;
      const optimisticTodo: Todo = {
        id: tempId,
        userId,
        title,
        isCompleted: false,
        createdAt: new Date().toISOString(),
      };

      setError(null);
      setTodos((prev) => [optimisticTodo, ...prev]);

      try {
        const created = await todoApi.create(title);
        if (!isMountedRef.current) return;

        setTodos((prev) => {
          const withoutTemp = prev.filter((item) => item.id !== tempId);
          const alreadyExists = withoutTemp.some((item) => item.id === created.id);
          const next = alreadyExists
            ? withoutTemp.map((item) => (item.id === created.id ? created : item))
            : [created, ...withoutTemp];
          return sortByCreatedDesc(next);
        });
      } catch (err) {
        if (!isMountedRef.current) return;
        setTodos((prev) => prev.filter((item) => item.id !== tempId));
        setError(err instanceof Error ? err.message : 'Failed to add task.');
      }
    },
    [userId]
  );

  const toggleTodo = useCallback(async (todo: Todo) => {
    if (todo.id.startsWith('temp-')) return;

    const nextCompleted = !todo.isCompleted;
    setError(null);
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, isCompleted: nextCompleted } : item
      )
    );

    try {
      const updated = await todoApi.update(todo.id, { isCompleted: nextCompleted });
      if (!isMountedRef.current) return;
      setTodos((prev) => prev.map((item) => (item.id === todo.id ? updated : item)));
    } catch (err) {
      if (!isMountedRef.current) return;
      // Roll back optimistic toggle
      setTodos((prev) =>
        prev.map((item) =>
          item.id === todo.id ? { ...item, isCompleted: todo.isCompleted } : item
        )
      );
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  }, []);

  const deleteTodo = useCallback(async (todo: Todo) => {
    setError(null);
    setTodos((prev) => prev.filter((item) => item.id !== todo.id));

    if (todo.id.startsWith('temp-')) return;

    try {
      await todoApi.delete(todo.id);
    } catch (err) {
      if (!isMountedRef.current) return;
      // Roll back optimistic delete
      setTodos((prev) => {
        if (prev.some((item) => item.id === todo.id)) return prev;
        return sortByCreatedDesc([todo, ...prev]);
      });
      setError(err instanceof Error ? err.message : 'Failed to delete task.');
    }
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return {
    todos,
    isLoading,
    isSyncing,
    realtimeStatus,
    error,
    addTodo,
    toggleTodo,
    deleteTodo,
    refreshTodos: () => fetchTodos({ silent: true }),
    dismissError,
  };
}
