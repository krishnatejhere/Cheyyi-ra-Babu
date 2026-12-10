export interface Todo {
  id: string;
  userId: string;
  title: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface TodoRow {
  id: string;
  user_id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
}

export function mapTodoRowToTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    isCompleted: row.is_completed,
    createdAt: row.created_at,
  };
}
