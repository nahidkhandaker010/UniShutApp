package com.unishut.repository;

import com.unishut.model.DriverApplication;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DriverApplicationRepository extends JpaRepository<DriverApplication, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select a from DriverApplication a where a.id = :id")
    java.util.Optional<DriverApplication> lockById(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.data.jpa.repository.Query("""
        select new com.unishut.model.DriverApplication$Summary(a.id, a.name, a.staffId,
            a.email, a.mobile, a.submittedAt, a.status, case when a.passwordHash is null then false else true end)
        from DriverApplication a order by a.submittedAt desc
        """)
    java.util.List<DriverApplication.Summary> summaries();

    boolean existsByEmailOrStaffId(String email, String staffId);
}
