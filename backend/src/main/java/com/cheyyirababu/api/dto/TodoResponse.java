package com.cheyyirababu.api.dto;

import com.cheyyirababu.api.entity.Todo;
import java.time.Instant;
import java.util.UUID;

public record TodoResponse(
        UUID id,
        UUID userId,
        String title,
        boolean isCompleted,
        Instant createdAt
) {
    public static TodoResponse from(Todo todo) {
        return new TodoResponse(
                todo.getId(),
                todo.getUserId(),
                todo.getTitle(),
                todo.isCompleted(),
                todo.getCreatedAt()
        );
    }
}
