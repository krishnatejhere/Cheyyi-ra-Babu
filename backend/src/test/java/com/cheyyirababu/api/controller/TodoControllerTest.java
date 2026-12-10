package com.cheyyirababu.api.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cheyyirababu.api.config.SecurityConfig;
import com.cheyyirababu.api.dto.TodoResponse;
import com.cheyyirababu.api.exception.TodoAccessDeniedException;
import com.cheyyirababu.api.exception.TodoNotFoundException;
import com.cheyyirababu.api.service.TodoService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest({HealthController.class, TodoController.class})
@Import(SecurityConfig.class)
@TestPropertySource(properties = {
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://example.com/.well-known/jwks.json"
})
class TodoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TodoService todoService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void healthIsPublic() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void todosRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/todos"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listTodosExtractsUserUuidFromJwtSubject() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-10T09:00:00Z");

        when(todoService.getTodos(userId))
                .thenReturn(List.of(new TodoResponse(todoId, userId, "Buy milk", false, now)));

        mockMvc.perform(get("/api/v1/todos")
                        .with(jwt().jwt(token -> token.subject(userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(todoId.toString()))
                .andExpect(jsonPath("$[0].userId").value(userId.toString()))
                .andExpect(jsonPath("$[0].title").value("Buy milk"))
                .andExpect(jsonPath("$[0].isCompleted").value(false));
    }

    @Test
    void createTodoReturnsCreated() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-10T09:00:00Z");

        when(todoService.createTodo(eq(userId), any()))
                .thenReturn(new TodoResponse(todoId, userId, "Ship MVP", false, now));

        mockMvc.perform(post("/api/v1/todos")
                        .with(jwt().jwt(token -> token.subject(userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Ship MVP\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Ship MVP"));
    }

    @Test
    void createTodoRejectsBlankTitle() throws Exception {
        UUID userId = UUID.randomUUID();

        mockMvc.perform(post("/api/v1/todos")
                        .with(jwt().jwt(token -> token.subject(userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void patchTodoUpdatesAndReturnsForbiddenForNonOwner() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-10T09:00:00Z");

        when(todoService.updateTodo(eq(userId), eq(todoId), any()))
                .thenReturn(new TodoResponse(todoId, userId, "Updated", true, now));

        mockMvc.perform(patch("/api/v1/todos/{id}", todoId)
                        .with(jwt().jwt(token -> token.subject(userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"is_completed\":true,\"title\":\"Updated\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isCompleted").value(true))
                .andExpect(jsonPath("$.title").value("Updated"));

        UUID otherTodoId = UUID.randomUUID();
        when(todoService.updateTodo(eq(userId), eq(otherTodoId), any()))
                .thenThrow(new TodoAccessDeniedException());

        mockMvc.perform(patch("/api/v1/todos/{id}", otherTodoId)
                        .with(jwt().jwt(token -> token.subject(userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"is_completed\":true}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void deleteTodoReturnsNoContentOrNotFound() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID todoId = UUID.randomUUID();

        doNothing().when(todoService).deleteTodo(userId, todoId);

        mockMvc.perform(delete("/api/v1/todos/{id}", todoId)
                        .with(jwt().jwt(token -> token.subject(userId.toString()))))
                .andExpect(status().isNoContent());

        verify(todoService).deleteTodo(userId, todoId);

        UUID missingId = UUID.randomUUID();
        doThrow(new TodoNotFoundException(missingId)).when(todoService).deleteTodo(userId, missingId);

        mockMvc.perform(delete("/api/v1/todos/{id}", missingId)
                        .with(jwt().jwt(token -> token.subject(userId.toString()))))
                .andExpect(status().isNotFound());
    }

    @Test
    void corsAllowsConfiguredOriginsAndBlocksUnknownOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/todos")
                        .header("Origin", "capacitor://localhost")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "capacitor://localhost"));

        mockMvc.perform(options("/api/v1/todos")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        mockMvc.perform(options("/api/v1/todos")
                        .header("Origin", "https://evil.example.com")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
