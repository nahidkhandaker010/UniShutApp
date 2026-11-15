package com.unishut.controller;
import com.unishut.dto.ReservationDTO;
import com.unishut.service.*;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/reservations")
public class ReservationController {
    private final ReservationService reservations;private final JourneyService journeys;private final UserService users;
    public ReservationController(ReservationService reservations,JourneyService journeys,UserService users){this.reservations=reservations;this.journeys=journeys;this.users=users;}
    private boolean student(Authentication a){return a.getAuthorities().stream().anyMatch(r->r.getAuthority().equals("ROLE_STUDENT"));}
    private void ownUser(Long id,Authentication a){if(!users.getUserByEmail(a.getName()).getId().equals(id))throw new AccessDeniedException("Use your own student account");}
    @PostMapping @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ReservationDTO> create(@RequestParam Long userId,@RequestParam Long tripId,Authentication a){
        ownUser(userId,a);var seats=journeys.seats(tripId,a.getName());
        Integer seat=java.util.stream.IntStream.rangeClosed(1,seats.capacity()).filter(n->!seats.occupiedSeats().contains(n)).boxed().findFirst().orElse(null);
        ReservationDTO r=journeys.hold(tripId,seat,a.getName());if("HELD".equals(r.getStatus()))r=journeys.confirm(r.getId(),a.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(r);
    }
    @GetMapping @PreAuthorize("hasRole('ADMIN')") public List<ReservationDTO> all(){return reservations.getAllReservations();}
    @GetMapping("/{id}") @PreAuthorize("hasAnyRole('ADMIN','DRIVER','STUDENT')")
    public ReservationDTO one(@PathVariable Long id,Authentication a){if(!journeys.canRead(id,a.getName()))throw new AccessDeniedException("Reservation access denied");return reservations.getReservationById(id);}
    @GetMapping("/user/{userId}") @PreAuthorize("hasAnyRole('ADMIN','STUDENT')")
    public List<ReservationDTO> byUser(@PathVariable Long userId,Authentication a){if(student(a))ownUser(userId,a);return reservations.getReservationsByUser(userId);}
    @GetMapping("/trip/{tripId}") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')")
    public List<ReservationDTO> byTrip(@PathVariable Long tripId,Authentication a){return reservations.getReservationsByTrip(tripId).stream().filter(r->journeys.canRead(r.getId(),a.getName())).toList();}
    @GetMapping("/my/user/{userId}/trip/{tripId}") @PreAuthorize("hasRole('STUDENT')")
    public ReservationDTO byUserTrip(@PathVariable Long userId,@PathVariable Long tripId,Authentication a){ownUser(userId,a);return reservations.getUserTripReservation(userId,tripId);}
    @DeleteMapping("/{id}") @PreAuthorize("hasAnyRole('DRIVER','STUDENT')")
    public ReservationDTO cancel(@PathVariable Long id,Authentication a){return student(a)?journeys.leave(id,a.getName()):journeys.staffCancel(id,a.getName());}
    public record StaffCancellation(String reason) {}
    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('ADMIN')")
    public ReservationDTO staffCancel(@PathVariable Long id, @RequestBody StaffCancellation request, Authentication a) {
        String reason = request.reason() == null ? "" : request.reason().strip();
        if (reason.isEmpty() || reason.length() > 300)
            throw new com.unishut.exception.BadRequestException("Enter a cancellation reason (up to 300 characters).");
        return journeys.staffCancel(id, a.getName(), reason);
    }
    @PostMapping("/trip/{tripId}/offer-next")
    @PreAuthorize("hasRole('ADMIN')")
    public ReservationDTO offerNext(@PathVariable Long tripId) {
        return journeys.offerNextSeat(tripId);
    }

    @PostMapping("/board/{qr}") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')")
    public ReservationDTO board(@PathVariable String qr,Authentication a){return journeys.legacyPunch(qr,a.getName());}
}
