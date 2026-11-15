package com.unishut.repository;

import com.unishut.model.AdminActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.util.List;

public interface AdminActivityRepository extends JpaRepository<AdminActivity, Long> {
    List<AdminActivity> findAllByOrderByIdDesc(Pageable page);
}
