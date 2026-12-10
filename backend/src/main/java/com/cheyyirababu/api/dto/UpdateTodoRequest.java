package com.cheyyirababu.api.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

public record UpdateTodoRequest(
        String title,
        @JsonAlias({"is_completed", "completed"})
        Boolean isCompleted
) {
}
