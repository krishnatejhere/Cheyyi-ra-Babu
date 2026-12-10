package com.cheyyirababu.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.cheyyirababu.api.dto.CreateTodoRequest;
import com.cheyyirababu.api.dto.TodoResponse;
import com.cheyyirababu.api.dto.UpdateTodoRequest;
import com.cheyyirababu.api.entity.Todo;
import com.cheyyirababu.api.exception.TodoAccessDeniedException;
import com.cheyyirababu.api.repository.TodoRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TodoServiceTest {

    @Mock
    private TodoRepository todoRepository;

    @InjectMocks
    private TodoService todoService;

    @Test
    void getTodosQueriesByUserIdDescending() {
        UUID userId = UUID.randomUUID();
        Todo todo = buildTodo(UUID.randomUUID(), userId, "Task 1", false);
        when(todoRepository.findAllByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(todo));

        List<TodoResponse> result = todoService.getTodos(userId);

        assertEquals(1, result.size());
        assertEquals("Task 1", result.getFirst().title());
        verify(todoRepository).findAllByUserIdOrderByCreatedAtDesc(userId);
    }

    @Test
    void createTodoTrimsTitleAndDefaultsIncomplete() {
        UUID userId = UUID.randomUUID();
        when(todoRepository.save(any(Todo.class))).thenAnswer(inv -> {
            Todo t = inv.getArgument(0);
            t.setId(UUID.randomUUID());
            t.setCreatedAt(Instant.now());
            return t;
        });

        TodoResponse created = todoService.createTodo(userId, new CreateTodoRequest("  New Task  "));

        assertEquals("New Task", created.title());
        assertFalse(created.isCompleted());
        assertEquals(userId, created.userId());
    }

    @Test
    void updateTodoTogglesWhenRequestIsEmpty() {
        UUID userId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Todo todo = buildTodo(todoId, userId, "Task", false);
        when(todoRepository.findById(todoId)).thenReturn(Optional.of(todo));
        when(todoRepository.save(any(Todo.class))).thenAnswer(inv -> inv.getArgument(0));

        TodoResponse updated = todoService.updateTodo(userId, todoId, null);

        assertTrue(updated.isCompleted());
    }

    @Test
    void updateTodoEnforcesOwnership() {
        UUID ownerId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Todo todo = buildTodo(todoId, ownerId, "Private task", false);
        when(todoRepository.findById(todoId)).thenReturn(Optional.of(todo));

        assertThrows(TodoAccessDeniedException.class,
                () -> todoService.updateTodo(otherUserId, todoId, new UpdateTodoRequest("Hack", true)));
    }

    @Test
    void deleteTodoEnforcesOwnership() {
        UUID ownerId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Todo todo = buildTodo(todoId, ownerId, "Private task", false);
        when(todoRepository.findById(todoId)).thenReturn(Optional.of(todo));

        assertThrows(TodoAccessDeniedException.class,
                () -> todoService.deleteTodo(otherUserId, todoId));
    }

    private Todo buildTodo(UUID id, UUID userId, String title, boolean completed) {
        Todo todo = new Todo(userId, title);
        todo.setId(id);
        todo.setCompleted(completed);
        todo.setCreatedAt(Instant.now());
        return todo;
    }
}
