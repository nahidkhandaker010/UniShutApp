package com.unishut;
import com.unishut.config.DemoScheduleInitializer;
import com.unishut.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;
@SpringBootTest(properties={"unishut.frontend.enabled=false","unishut.gps.enabled=false","unishut.journeys.scheduler-enabled=false","unishut.demo-data.enabled=true","spring.datasource.url=jdbc:h2:mem:demo_schedule_test;DB_CLOSE_DELAY=-1"})
class DemoScheduleTest {
 @Autowired DemoScheduleInitializer initializer;@Autowired TripRepository trips;@Autowired BusRepository buses;@Autowired ReservationRepository reservations;@Autowired UserRepository users;
 @Test void suppliesFiveFutureSchedulesWithoutFakeBookingsOrChangingExistingRecords(){
   assertEquals(5,trips.count());assertEquals(5,buses.count());assertEquals(0,reservations.count());
   assertTrue(trips.findAll().stream().allMatch(t->t.getStartTime().isAfter(LocalDateTime.now())));
   long accounts=users.count();var ids=trips.findAll().stream().map(t->t.getId()).sorted().toList();
   initializer.run();assertEquals(ids,trips.findAll().stream().map(t->t.getId()).sorted().toList());assertEquals(accounts,users.count());
 }
}
