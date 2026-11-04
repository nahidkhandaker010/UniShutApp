package com.unishut.controller;
import com.unishut.dto.ReservationDTO;
import com.unishut.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/journeys")
@PreAuthorize("hasRole('STUDENT')")
public class JourneyController {
    private final JourneyService journeys;private final TripService trips;private final BusService buses;private final RouteService routes;
    public JourneyController(JourneyService journeys,TripService trips,BusService buses,RouteService routes){this.journeys=journeys;this.trips=trips;this.buses=buses;this.routes=routes;}
    public record Hold(@NotNull @Positive Long tripId,Integer seat){}
    public record Toggle(boolean enabled){}
    public record Coordinate(@NotNull Double latitude,@NotNull Double longitude){}
    public record State(@NotBlank String status){}
    public record GPS(@NotNull Double latitude,@NotNull Double longitude,Double speedKmh){}
    public record Punch(@NotNull @Positive Long tripId,@NotBlank @Pattern(regexp="[0-9]{9}") String studentId){}
    @GetMapping("/seats/{tripId}") public JourneyService.SeatSnapshot seats(@PathVariable Long tripId,Authentication a){return journeys.seats(tripId,a.getName());}
    @PostMapping("/hold") public ReservationDTO hold(@Valid @RequestBody Hold body,Authentication a){return journeys.hold(body.tripId(),body.seat(),a.getName());}
    @PostMapping("/{id}/confirm") public ReservationDTO confirm(@PathVariable Long id,Authentication a){return journeys.confirm(id,a.getName());}
    @DeleteMapping("/{id}") public ReservationDTO leave(@PathVariable Long id,Authentication a){return journeys.leave(id,a.getName());}
    @GetMapping("/{id}") public JourneyService.Journey detail(@PathVariable Long id,Authentication a){return journeys.detail(id,a.getName(),trips,buses,routes);}
    @PatchMapping("/{id}/alerts") public ReservationDTO alerts(@PathVariable Long id,@RequestBody Toggle body,Authentication a){return journeys.alerts(id,body.enabled(),a.getName());}
    @PatchMapping("/{id}/sharing") public ReservationDTO sharing(@PathVariable Long id,@RequestBody Toggle body,Authentication a){return journeys.sharing(id,body.enabled(),a.getName());}
    @PostMapping("/{id}/location") public void location(@PathVariable Long id,@Valid @RequestBody Coordinate body,Authentication a){journeys.passengerLocation(id,body.latitude(),body.longitude(),a.getName());}
    @GetMapping("/trips/{id}/passenger-locations") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')")
    public java.util.List<JourneyService.PassengerPosition> passengers(@PathVariable Long id,Authentication a){return journeys.passengerPositions(id,a.getName());}
    @PatchMapping("/trips/{id}/state") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')")
    public com.unishut.dto.TripDTO state(@PathVariable Long id,@Valid @RequestBody State body,Authentication a){return journeys.state(id,body.status(),a.getName(),trips);}
    @PostMapping("/trips/{id}/gps") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')")
    public com.unishut.dto.BusLocationDTO gps(@PathVariable Long id,@Valid @RequestBody GPS body,Authentication a){return journeys.gps(id,body.latitude(),body.longitude(),body.speedKmh(),a.getName());}
    @PostMapping("/id-punch") @PreAuthorize("hasAnyRole('ADMIN','DRIVER')") public ReservationDTO punch(@Valid @RequestBody Punch body,Authentication a){return journeys.punch(body.tripId(),body.studentId(),a.getName());}
}
