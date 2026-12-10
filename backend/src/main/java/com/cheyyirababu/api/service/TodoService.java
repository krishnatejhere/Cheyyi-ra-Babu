package com.cheyyirababu.api.service;

import com.cheyyirababu.api.dto.CreateTodoRequest;
import com.cheyyirababu.api.dto.TodoResponse;
import com.cheyyirababu.api.dto.UpdateTodoRequest;
import com.cheyyirababu.api.entity.Todo;
import com.cheyyirababu.api.exception.TodoAccessDeniedException;
import com.cheyyirababu.api.exception.TodoNotFoundException;
import com.cheyyirababu.api.repository.TodoRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TodoService {

    private final TodoRepository todoRepository;

    public TodoService(TodoRepository todoRepository) {
        this.todoRepository = todoRepository;
    }

    @Transactional(readOnly = true)
    public List<TodoResponse> getTodos(UUID userId) {
        return todoRepository.findAllByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(TodoResponse::from)
                .toList();
    }

    @Transactional
    public TodoResponse createTodo(UUID userId, CreateTodoRequest request) {
        Todo todo = new Todo(userId, request.title().trim());
        Todo saved = todoRepository.save(todo);
        return TodoResponse.from(saved);
    }

    @Transactional
    public TodoResponse updateTodo(UUID userId, UUID todoId, UpdateTodoRequest request) {
        Todo todo = getOwnedTodo(userId, todoId);

        if (request == null || (request.title() == null && request.isCompleted() == null)) {
            todo.setCompleted(!todo.isCompleted());
        } else {
            if (request.title() != null) {
                String trimmedTitle = request.title().trim();
                if (trimmedTitle.isEmpty()) {
                    throw new IllegalArgumentException("Title must not be blank");
                }
                todo.setTitle(trimmedTitle);
            }
            if (request.isCompleted() != null) {
                todo.setCompleted(request.isCompleted());
            }
        }

        Todo saved = todoRepository.save(todo);
        return TodoResponse.from(saved);
    }

    @Transactional
    public void deleteTodo(UUID userId, UUID todoId) {
        Todo todo = getOwnedTodo(userId, todoId);
        todoRepository.delete(todo);
    }

    private Todo getOwnedTodo(UUID userId, UUID todoId) {
        Todo todo = todoRepository.findById(todoId)
                .orElseThrow(() -> new TodoNotFoundException(todoId));
        if (!todo.getUserId().equals(userId)) {
            throw new TodoAccessDeniedException();
        }
        return todo;
    }
}
