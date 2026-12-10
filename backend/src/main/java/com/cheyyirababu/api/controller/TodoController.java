package com.cheyyirababu.api.controller;

import com.cheyyirababu.api.dto.CreateTodoRequest;
import com.cheyyirababu.api.dto.TodoResponse;
import com.cheyyirababu.api.dto.UpdateTodoRequest;
import com.cheyyirababu.api.service.TodoService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/todos")
public class TodoController {

    private final TodoService todoService;

    public TodoController(TodoService todoService) {
        this.todoService = todoService;
    }

    @GetMapping({"", "/"})
    public List<TodoResponse> listTodos(@AuthenticationPrincipal Jwt jwt) {
        return todoService.getTodos(extractUserId(jwt));
    }

    @PostMapping({"", "/"})
    public ResponseEntity<TodoResponse> createTodo(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateTodoRequest request
    ) {
        TodoResponse created = todoService.createTodo(extractUserId(jwt), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    public TodoResponse updateTodo(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID id,
            @RequestBody(required = false) UpdateTodoRequest request
    ) {
        return todoService.updateTodo(extractUserId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTodo(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID id
    ) {
        todoService.deleteTodo(extractUserId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    private UUID extractUserId(Jwt jwt) {
        if (jwt == null || jwt.getSubject() == null || jwt.getSubject().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing JWT subject");
        }
        try {
            return UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid user UUID in JWT subject");
        }
    }
}
