package com.cheyyirababu.api.repository;

import com.cheyyirababu.api.entity.Todo;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TodoRepository extends JpaRepository<Todo, UUID> {

    List<Todo> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
}
