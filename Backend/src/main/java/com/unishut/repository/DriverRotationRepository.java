package com.unishut.repository;
import com.unishut.model.DriverRotation;
import org.springframework.data.jpa.repository.*;
public interface DriverRotationRepository extends JpaRepository<DriverRotation,Long>{
 @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
 @Query("select r from DriverRotation r where r.id=1") DriverRotation lock();
}
