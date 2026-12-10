package com.cheyyirababu.api.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateTodoRequest(
        @NotBlank(message = "Title must not be blank")
        String title
) {
}
