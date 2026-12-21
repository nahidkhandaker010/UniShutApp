package com.unishut;

import com.unishut.dto.ReservationDTO;
import com.unishut.model.*;
import com.unishut.repository.*;
import com.unishut.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.access.AccessDeniedException;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"unishut.frontend.enabled=false","unishut.demo-data.enabled=false","unishut.gps.enabled=false","unishut.journeys.scheduler-enabled=false","spring.datasource.url=jdbc:h2:mem:journey_test;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
class JourneyFlowTest {
 @Autowired JourneyService journeys; @Autowired UserRepository users; @Autowired BusRepository buses;
 @Autowired RouteRepository routes; @Autowired TripRepository trips; @Autowired ReservationRepository reservations;
 @Autowired TripService tripService; @Autowired BusService busService; @Autowired RouteService routeService;
 @Autowired NotificationService notifications; @Autowired com.unishut.security.JwtService jwt; @Autowired MockMvc mvc;
 private static final java.util.concurrent.atomic.AtomicInteger ids=new java.util.concurrent.atomic.AtomicInteger(11221000);
 private User first,second,third,driver,otherDriver,admin;private Trip trip;
 private User user(String role){String seed=UUID.randomUUID().toString();User u=new User("Synthetic "+role,seed+"@uiu.ac.bd","unused-hash",role,role.equals("STUDENT")?String.format("%09d",ids.incrementAndGet()):null);return users.save(u);}
 @BeforeEach void setup(){admin=user("ADMIN");first=user("STUDENT");second=user("STUDENT");third=user("STUDENT");driver=user("DRIVER");otherDriver=user("DRIVER");Bus b=new Bus();b.setNumber("TEST-"+UUID.randomUUID().toString().substring(0,12));b.setPlate("TEST-"+UUID.randomUUID().toString().substring(0,12));b.setCapacity(2);b.setStatus("ACTIVE");b.setDriver(driver);b=buses.save(b);Route r=new Route();r.setName("Synthetic campus route "+UUID.randomUUID().toString().substring(0,8));r.setOrigin("Campus");r.setDestination("Test terminal");r.setStops(List.of("Campus","Test terminal"));r.setDistanceKm(5.0);r=routes.save(r);trip=new Trip();trip.setBus(b);trip.setRoute(r);trip.setStatus("SCHEDULED");trip.setStartTime(LocalDateTime.now().plusHours(2));trip=trips.save(trip);}
 private ReservationDTO confirmed(User user,int seat){ReservationDTO r=journeys.hold(trip.getId(),seat,user.getEmail());return journeys.confirm(r.getId(),user.getEmail());}
 private void expire(ReservationDTO r){Reservation entity=reservations.findById(r.getId()).orElseThrow();entity.setExpiresAt(LocalDateTime.now().minusSeconds(1));reservations.saveAndFlush(entity);journeys.sweep();}
 private String auth(User u){return "Bearer "+jwt.generateToken(u.getEmail(),u.getRole());}
 @Test void confirmedBookingExpiresAfterThirtyMinutesAndReleasesSeat(){
   var r=confirmed(first,1);
   assertNotNull(r.getExpiresAt());
   long seconds=Duration.between(LocalDateTime.now(),r.getExpiresAt()).toSeconds();
   assertTrue(seconds>1790 && seconds<=1800);
   journeys.confirm(r.getId(),first.getEmail());
   assertEquals(r.getExpiresAt(),reservations.findById(r.getId()).orElseThrow().getExpiresAt());
   expire(r);
   assertEquals("CANCELLED",reservations.findById(r.getId()).orElseThrow().getStatus());
   assertTrue(journeys.seats(trip.getId(),second.getEmail()).occupiedSeats().isEmpty());
 }
 @Test void seatHoldBlocksOtherStudentAndExpiryReleasesIt(){var hold=journeys.hold(trip.getId(),2,first.getEmail());assertEquals("HELD",hold.getStatus());assertNotNull(hold.getExpiresAt());assertThrows(RuntimeException.class,()->journeys.hold(trip.getId(),2,second.getEmail()));assertEquals(List.of(2),journeys.seats(trip.getId(),second.getEmail()).occupiedSeats());expire(hold);assertEquals("CANCELLED",reservations.findById(hold.getId()).orElseThrow().getStatus());assertEquals("HELD",journeys.hold(trip.getId(),2,second.getEmail()).getStatus());}
 @Test void fifoPromotesWithSixtySecondClaimAndReleasesUnclaimedOffer(){var a=confirmed(first,1);confirmed(second,2);var wait=journeys.hold(trip.getId(),null,third.getEmail());User fourth=user("STUDENT");var wait2=journeys.hold(trip.getId(),null,fourth.getEmail());assertEquals(1,wait.getQueuePosition());assertEquals(2,wait2.getQueuePosition());journeys.leave(a.getId(),first.getEmail());var offer=journeys.detail(wait.getId(),third.getEmail(),tripService,busService,routeService).reservation();assertEquals("OFFERED",offer.getStatus());assertTrue(Duration.between(LocalDateTime.now(),offer.getExpiresAt()).toSeconds()<=60);expire(offer);var next=journeys.detail(wait2.getId(),fourth.getEmail(),tripService,busService,routeService).reservation();assertEquals("OFFERED",next.getStatus());assertEquals("CONFIRMED",journeys.confirm(next.getId(),fourth.getEmail()).getStatus());}
 @Test void onlyAdminCanPunchAndStudentCannotSelfBoardOrReadAnotherPass() throws Exception {var r=confirmed(first,1);trip.setStatus("BOARDING");trips.save(trip);assertThrows(AccessDeniedException.class,()->journeys.punch(trip.getId(),first.getUniversityId(),otherDriver.getEmail()));assertThrows(AccessDeniedException.class,()->journeys.detail(r.getId(),second.getEmail(),tripService,busService,routeService));mvc.perform(post("/journeys/id-punch").header("Authorization",auth(first)).contentType("application/json").content("{\"tripId\":"+trip.getId()+",\"studentId\":\"011221063\"}")).andExpect(status().isForbidden());assertThrows(AccessDeniedException.class,()->journeys.punch(trip.getId(),first.getUniversityId(),driver.getEmail()));var boarded=journeys.punch(trip.getId(),first.getUniversityId(),admin.getEmail());assertEquals("BOARDED",boarded.getStatus());assertNotNull(boarded.getBoardedAt());assertThrows(RuntimeException.class,()->journeys.punch(trip.getId(),first.getUniversityId(),admin.getEmail()));}
 @Test void cancellationCutoffAndLocationConsentAreEnforced(){var r=confirmed(first,1);trip.setStartTime(LocalDateTime.now().plusMinutes(2));trip.setStatus("BOARDING");trips.save(trip);assertThrows(RuntimeException.class,()->journeys.leave(r.getId(),first.getEmail()));journeys.punch(trip.getId(),first.getUniversityId(),admin.getEmail());assertThrows(AccessDeniedException.class,()->journeys.passengerLocation(r.getId(),23.8,90.4,first.getEmail()));journeys.sharing(r.getId(),true,first.getEmail());journeys.passengerLocation(r.getId(),23.8,90.4,first.getEmail());assertEquals(1,journeys.passengerPositions(trip.getId(),driver.getEmail()).size());assertThrows(AccessDeniedException.class,()->journeys.passengerPositions(trip.getId(),otherDriver.getEmail()));journeys.sharing(r.getId(),false,first.getEmail());assertThrows(AccessDeniedException.class,()->journeys.passengerLocation(r.getId(),23.8,90.4,first.getEmail()));}
 @Test void sameSeatConcurrentRequestsHaveOnlyOneWinner() throws Exception {var pool=Executors.newFixedThreadPool(2);var start=new CountDownLatch(1);try{var a=pool.submit(()->{start.await();try{journeys.hold(trip.getId(),1,first.getEmail());return true;}catch(RuntimeException e){return false;}});var b=pool.submit(()->{start.await();try{journeys.hold(trip.getId(),1,second.getEmail());return true;}catch(RuntimeException e){return false;}});start.countDown();assertNotEquals(a.get(15,TimeUnit.SECONDS),b.get(15,TimeUnit.SECONDS));assertEquals(1,journeys.seats(trip.getId(),third.getEmail()).occupiedSeats().size());}finally{pool.shutdownNow();}}
 @Test void boardingAlertIsSentOnceWhenBoardingOpens(){var r=confirmed(first,1);journeys.alerts(r.getId(),true,first.getEmail());int before=notifications.getUserNotifications(first.getId()).size();trip.setStatus("BOARDING");trips.save(trip);journeys.sweep();assertEquals(before+1,notifications.getUserNotifications(first.getId()).size());journeys.sweep();assertEquals(before+1,notifications.getUserNotifications(first.getId()).size());}
 @Test void httpSeatAndHoldResponsesUsePrivateOwnerAndAuthoritativeSeat() throws Exception {mvc.perform(post("/journeys/hold").header("Authorization",auth(first)).contentType("application/json").content("{\"tripId\":"+trip.getId()+",\"seat\":2}")).andExpect(status().isOk()).andExpect(jsonPath("serialNumber").value(2)).andExpect(jsonPath("status").value("HELD"));mvc.perform(get("/journeys/seats/"+trip.getId()).header("Authorization",auth(second))).andExpect(status().isOk()).andExpect(jsonPath("occupiedSeats[0]").value(2)).andExpect(jsonPath("mine").isEmpty());mvc.perform(get("/reservations/user/"+first.getId()).header("Authorization",auth(second))).andExpect(status().isForbidden());}
 @Test void assignedDriverStateAndGpsFeedUpdateTracking() throws Exception {
    assertThrows(AccessDeniedException.class,()->journeys.state(trip.getId(),"BOARDING",otherDriver.getEmail(),tripService));
    assertEquals("BOARDING",journeys.state(trip.getId(),"BOARDING",driver.getEmail(),tripService).getStatus());
    var location=journeys.gps(trip.getId(),23.81,90.42,25.0,driver.getEmail());
    assertEquals(23.81,location.getLatitude());
    var r=confirmed(first,1);
    assertNotNull(journeys.detail(r.getId(),first.getEmail(),tripService,busService,routeService).location());
    mvc.perform(post("/journeys/id-punch").header("Authorization",auth(admin)).contentType("application/json")
      .content("{\"tripId\":"+trip.getId()+",\"studentId\":\""+first.getUniversityId()+"\"}"))
      .andExpect(status().isOk()).andExpect(jsonPath("status").value("BOARDED"));
    assertEquals("IN_PROGRESS",journeys.state(trip.getId(),"IN_PROGRESS",driver.getEmail(),tripService).getStatus());
 }

 @Test void notificationEndpointsExposeOnlyOwnersRecords() throws Exception {
    var note=notifications.createSystemNotification(first.getId(),"Synthetic private test notification");
    mvc.perform(get("/notifications/user/"+first.getId()).header("Authorization",auth(first))).andExpect(status().isOk());
    mvc.perform(get("/notifications/user/"+first.getId()).header("Authorization",auth(second))).andExpect(status().isForbidden());
    mvc.perform(get("/notifications/"+note.getId()).header("Authorization",auth(second))).andExpect(status().isForbidden());
 }

 @Test void adminCancellationRequiresReasonAndRecordsAudit() throws Exception {
    var booking = confirmed(first, 1);
    var admin = user("ADMIN");
    var path = "/reservations/" + booking.getId() + "/cancel";
    mvc.perform(post(path).header("Authorization",auth(admin)).contentType("application/json")
       .content("{\"reason\":\"  \"}")).andExpect(status().isBadRequest());
    mvc.perform(post(path).header("Authorization",auth(driver)).contentType("application/json")
       .content("{\"reason\":\"Shift changed\"}")).andExpect(status().isForbidden());
    mvc.perform(post(path).header("Authorization",auth(admin)).contentType("application/json")
       .content("{\"reason\":\"Shift changed\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
    mvc.perform(get("/admin/activity").header("Authorization",auth(admin))).andExpect(status().isOk())
       .andExpect(jsonPath("$[0].action").value("RESERVATION_CANCELLED"))
       .andExpect(jsonPath("$[0].subjectId").value(booking.getId().intValue()))
       .andExpect(jsonPath("$[0].reason").value("Shift changed"));
    mvc.perform(get("/admin/activity").header("Authorization",auth(first))).andExpect(status().isForbidden());
 }

 @Test void suspensionBlocksExistingDriverTokenAndProtectsAdminAccess() throws Exception {
    var admin = user("ADMIN");
    var driverToken = auth(driver);
    var path = "/users/" + driver.getId() + "/access";
    mvc.perform(patch("/users/" + admin.getId() + "/access").header("Authorization",auth(admin))
       .contentType("application/json").content("{\"enabled\":false}")).andExpect(status().isBadRequest());
    mvc.perform(patch(path).header("Authorization",auth(admin)).contentType("application/json")
       .content("{\"enabled\":false}")).andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(false));
    mvc.perform(get("/users/me").header("Authorization",driverToken)).andExpect(status().isForbidden());
    mvc.perform(patch(path).header("Authorization",auth(admin)).contentType("application/json")
       .content("{\"enabled\":true}")).andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(true));
    mvc.perform(get("/users/me").header("Authorization",driverToken)).andExpect(status().isOk());
 }

}
