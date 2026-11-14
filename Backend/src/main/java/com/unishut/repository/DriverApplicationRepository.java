package com.unishut.repository;

import com.unishut.model.DriverApplication;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DriverApplicationRepository extends JpaRepository<DriverApplication, Long> {
    boolean existsByEmailOrStaffId(String email, String staffId);
}
