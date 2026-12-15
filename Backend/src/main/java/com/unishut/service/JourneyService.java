package com.unishut.service;

import com.unishut.dto.*;
import com.unishut.model.*;
import com.unishut.repository.*;
import com.unishut.exception.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;
import java.time.*;
import java.util.*;

@Service
@Transactional
public class JourneyService {
    @org.springframework.beans.factory.annotation.Autowired private ShuttleSettingsService shuttleSettings;
    public static final int BOARDING_EXPIRY_MINUTES = 30, HOLD_MINUTES = 5, OFFER_SECONDS = 60, CANCELLATION_MINUTES = 3;
    private final AdminActivityRepository activity;
    @jakarta.persistence.PersistenceContext private jakarta.persistence.EntityManager entityManager;
    private final TripRepository trips;
    private final ReservationRepository reservations;
    private final UserRepository users;
    private final ReservationService serializer;
    private final NotificationService notifications;
    private final LocationService locations;
    private final LocationRepository locationRepository;
    public JourneyService(TripRepository trips, ReservationRepository reservations, UserRepository users,
                          ReservationService serializer, NotificationService notifications, LocationService locations, LocationRepository locationRepository, AdminActivityRepository activity) {
        this.trips=trips; this.reservations=reservations; this.users=users; this.serializer=serializer;
        this.notifications=notifications; this.locations=locations; this.locationRepository=locationRepository;
        this.activity=activity;
    }
    private User actor(String email) { return users.findByEmail(email).orElseThrow(()->new AccessDeniedException("Account unavailable")); }
    private Trip lock(Long id) { Trip t=trips.lockById(id).orElseThrow(()->new ResourceNotFoundException("Trip not found")); entityManager.refresh(t); return t; }
    private List<Reservation> entries(Trip trip) { return reservations.findByTripOrderByIssuedAtAsc(trip); }
    private boolean occupies(Reservation r) { return Set.of("HELD","OFFERED","CONFIRMED","BOARDED").contains(r.getStatus()); }
    private Reservation own(Long id, String email) {
        Reservation r=reservations.findById(id).orElseThrow(()->new ResourceNotFoundException("Reservation not found"));
        if(!r.getUser().getEmail().equals(email)) throw new AccessDeniedException("This reservation belongs to another student");
        return r;
    }
    private Reservation lockedOwn(Long id,String email) { Reservation r=own(id,email); lock(r.getTrip().getId()); entityManager.refresh(r); expire(r.getTrip()); return r; }
    private void bookable(Trip trip) {
        if(!Set.of("SCHEDULED","BOARDING").contains(trip.getStatus()) || trip.getStartTime().isBefore(LocalDateTime.now()))
            throw new BadRequestException("Booking is closed for this trip");
        if(trip.getBus()==null || trip.getBus().getCapacity()==null || trip.getBus().getCapacity()<1)
            throw new BadRequestException("A valid shuttle must be assigned first");
    }
    private void cancel(Reservation r) {
        r.setStatus("CANCELLED");r.setSeatNumber(null);r.setSerialNumber(null);r.setQueuePosition(null);
        r.setExpiresAt(null);r.setQr(null);r.setArrivalAlert(false);r.setShareLocation(false);r.clearPassengerLocation();
        reservations.saveAndFlush(r);
    }
    private void promote(Trip trip) {
        if(trip.getBus()==null || trip.getBus().getCapacity()==null || !Set.of("SCHEDULED","BOARDING").contains(trip.getStatus()) || trip.getStartTime().isBefore(LocalDateTime.now())) return;
        List<Reservation> list=entries(trip);
        Set<Integer> occupied=new HashSet<>();for(Reservation r:list)if(occupies(r))occupied.add(r.getSerialNumber());
        List<Reservation> waiting=list.stream().filter(r->"WAITLISTED".equals(r.getStatus())).sorted(Comparator.comparing(Reservation::getIssuedAt).thenComparing(Reservation::getId)).toList();
        int index=0;
        for(int seat=1;seat<=trip.getBus().getCapacity() && index<waiting.size();seat++) if(!occupied.contains(seat)) {
            Reservation r=waiting.get(index++);r.setStatus("OFFERED");r.setSerialNumber(seat);r.setSeatNumber("S-"+seat);r.setQueuePosition(null);
            r.setExpiresAt(LocalDateTime.now().plusSeconds(OFFER_SECONDS));reservations.save(r);
            notifications.createReservationNotification(r.getUser().getId(),"A seat is available. Confirm within " + OFFER_SECONDS + " seconds to keep it.");
        }
        int position=1;for(Reservation r:waiting)if("WAITLISTED".equals(r.getStatus()))r.setQueuePosition(position++);
    }
    public ReservationDTO offerNextSeat(Long tripId) {
        Trip trip = lock(tripId);
        bookable(trip);
        Reservation next = entries(trip).stream()
                .filter(r -> "WAITLISTED".equals(r.getStatus()))
                .min(Comparator.comparing(Reservation::getIssuedAt).thenComparing(Reservation::getId))
                .orElseThrow(() -> new BadRequestException("This trip has no waiting passengers."));
        expire(trip);
        if (!"OFFERED".equals(next.getStatus())) {
            throw new BadRequestException("There is no available seat to offer.");
        }
        return serializer.toDTO(next);
    }

    private void expire(Trip trip) {
        LocalDateTime now=LocalDateTime.now();
        for(Reservation r:entries(trip)) if(Set.of("HELD","OFFERED","CONFIRMED").contains(r.getStatus()) && r.getExpiresAt()!=null && !r.getExpiresAt().isAfter(now)) cancel(r);
        if(Set.of("IN_PROGRESS","COMPLETED","CANCELLED").contains(trip.getStatus())) {
            for(Reservation r:entries(trip)) if(Set.of("HELD","OFFERED","WAITLISTED").contains(r.getStatus())) {
                notifications.createTripNotification(r.getUser().getId(),"Your unconfirmed place was released because this trip is no longer accepting reservations.");cancel(r);
            }
        }
        promote(trip);
        for(Reservation r:entries(trip)) {
            if(r.isArrivalAlert() && "CONFIRMED".equals(r.getStatus()) && "BOARDING".equals(trip.getStatus())) {
                notifications.createTripNotification(r.getUser().getId(), "Your shuttle is boarding. Head to the departure stop and punch your ID card.");
                r.setArrivalAlert(false);
            }
            if(!Set.of("BOARDING","IN_PROGRESS").contains(trip.getStatus())) {r.setShareLocation(false);r.clearPassengerLocation();}
        }
    }
    public void sweep() { for(Long id:trips.findAll().stream().map(Trip::getId).sorted().toList()){Trip trip=lock(id);expire(trip);} }
    public boolean canRead(Long id,String email) {
        User u=actor(email);Reservation r=reservations.findById(id).orElseThrow(()->new ResourceNotFoundException("Reservation not found"));
        return "ADMIN".equals(u.getRole()) || r.getUser().getId().equals(u.getId()) || ("DRIVER".equals(u.getRole()) && r.getTrip().getBus().getDriver()!=null && r.getTrip().getBus().getDriver().getId().equals(u.getId()));
    }
    public ReservationDTO staffCancel(Long id,String email) {
        return staffCancel(id,email,null);
    }
    public ReservationDTO staffCancel(Long id,String email,String reason) {
        if(!canRead(id,email))throw new AccessDeniedException("Reservation access denied");
        Reservation r=reservations.findById(id).orElseThrow();lock(r.getTrip().getId());entityManager.refresh(r);
        if("BOARDED".equals(r.getStatus()))throw new BadRequestException("Boarded reservations cannot be cancelled");
        if("CANCELLED".equals(r.getStatus()))throw new BadRequestException("Reservation is already cancelled");
        cancel(r);promote(r.getTrip());
        activity.save(new AdminActivity(actor(email).getId(),"RESERVATION_CANCELLED",id,r.getTrip().getId(),reason));
        notifications.createReservationNotification(r.getUser().getId(),"The shuttle operator cancelled your reservation.");
        return serializer.toDTO(r);
    }
    public ReservationDTO legacyPunch(String qr,String email) {Reservation r=reservations.findByQr(qr).orElseThrow(()->new BadRequestException("Boarding reference not found"));return punch(r.getTrip().getId(),r.getUser().getUniversityId(),email);}
    public record SeatSnapshot(int capacity,List<Integer> occupiedSeats,ReservationDTO mine,int waiting,LocalDateTime serverTime) {}
    public SeatSnapshot seats(Long tripId,String email) {
        Trip trip=lock(tripId);expire(trip);List<Reservation> list=entries(trip);
        Reservation mine=list.stream().filter(r->r.getUser().getEmail().equals(email)&&!"CANCELLED".equals(r.getStatus())).findFirst().orElse(null);
        return new SeatSnapshot(trip.getBus().getCapacity(),list.stream().filter(this::occupies).map(Reservation::getSerialNumber).filter(Objects::nonNull).toList(),serializer.toDTO(mine),
                (int)list.stream().filter(r->"WAITLISTED".equals(r.getStatus())).count(),LocalDateTime.now());
    }
    public ReservationDTO hold(Long tripId,Integer seat,String email) {
        User user=actor(email);if(!"STUDENT".equals(user.getRole())) throw new AccessDeniedException("Student account required");
        Trip trip=lock(tripId);expire(trip);bookable(trip);List<Reservation> list=entries(trip);
        Reservation r=reservations.findByUserAndTrip(user,trip).orElse(null);
        if(r!=null&&!"CANCELLED".equals(r.getStatus())) {
            if("HELD".equals(r.getStatus()) && Objects.equals(r.getSerialNumber(),seat)) return serializer.toDTO(r);
            throw new BadRequestException("You already have a reservation for this trip");
        }
        Set<Integer> occupied=new HashSet<>();for(Reservation entry:list)if(occupies(entry))occupied.add(entry.getSerialNumber());
        boolean full=occupied.size()>=trip.getBus().getCapacity();
        if(!full && (seat==null || seat<1 || seat>trip.getBus().getCapacity())) throw new BadRequestException("Select a valid seat");
        if(!full && occupied.contains(seat)) throw new BadRequestException("This seat was just taken. Choose another seat");
        if(r==null)r=new Reservation();r.setUser(user);r.setTrip(trip);r.setIssuedAt(LocalDateTime.now());r.setQr(null);r.setBoardedAt(null);r.setArrivalAlert(false);r.setShareLocation(false);
        if(full){r.setStatus("WAITLISTED");r.setSerialNumber(null);r.setSeatNumber(null);r.setExpiresAt(null);r.setQueuePosition((int)list.stream().filter(x->"WAITLISTED".equals(x.getStatus())).count()+1);}
        else{r.setStatus("HELD");r.setSerialNumber(seat);r.setSeatNumber("S-"+seat);r.setQueuePosition(null);r.setExpiresAt(LocalDateTime.now().plusMinutes(HOLD_MINUTES));}
        reservations.saveAndFlush(r);return serializer.toDTO(r);
    }
    public ReservationDTO confirm(Long id,String email) {
        Reservation r=lockedOwn(id,email);
        if("CONFIRMED".equals(r.getStatus()))return serializer.toDTO(r);
        if(!Set.of("HELD","OFFERED").contains(r.getStatus()))throw new BadRequestException("Seat hold expired or no seat is offered. Please reserve again");
        bookable(r.getTrip());r.setStatus("CONFIRMED");r.setExpiresAt(LocalDateTime.now().plusMinutes(shuttleSettings.get().boardingExpiryMinutes));
        notifications.createReservationNotification(r.getUser().getId(),"Seat "+r.getSeatNumber()+" confirmed. Punch your student ID card when boarding.");
        return serializer.toDTO(r);
    }
    public ReservationDTO leave(Long id,String email) {
        Reservation r=lockedOwn(id,email);
        if("BOARDED".equals(r.getStatus()))throw new BadRequestException("A boarded reservation cannot be cancelled");
        if("CONFIRMED".equals(r.getStatus()) && !r.getTrip().getStartTime().minusMinutes(CANCELLATION_MINUTES).isAfter(LocalDateTime.now()))
            throw new BadRequestException("Cancellation closes " + CANCELLATION_MINUTES + " minutes before departure. Contact the shuttle operator");
        cancel(r);promote(r.getTrip());return serializer.toDTO(r);
    }
    public record Journey(ReservationDTO reservation,TripDTO trip,BusDTO bus,RouteDTO route,BusLocationDTO location,int ahead,int waiting,int capacity,LocalDateTime serverTime) {}
    private final static Set<String> SEATED=Set.of("CONFIRMED","BOARDED");
    public Journey detail(Long id,String email,TripService tripService,BusService busService,RouteService routeService) {
        Reservation r=lockedOwn(id,email);Trip t=r.getTrip();List<Reservation> list=entries(t);
        int ahead="WAITLISTED".equals(r.getStatus())?Math.max(0,Objects.requireNonNullElse(r.getQueuePosition(),1)-1):
                (int)list.stream().filter(x->"CONFIRMED".equals(x.getStatus()) && x.getIssuedAt().isBefore(r.getIssuedAt())).count();
        BusLocationDTO loc=locationRepository.findFirstByTripOrderByRecordedAtDesc(t).map(locations::toDTO).orElse(null);
        return new Journey(serializer.toDTO(r),tripService.toDTO(t),busService.toDTO(t.getBus()),routeService.toDTO(t.getRoute()),loc,ahead,
                (int)list.stream().filter(x->"WAITLISTED".equals(x.getStatus())).count(),t.getBus().getCapacity(),LocalDateTime.now());
    }
    public ReservationDTO alerts(Long id,boolean enabled,String email) {Reservation r=lockedOwn(id,email);if(!SEATED.contains(r.getStatus()))throw new BadRequestException("A confirmed reservation is required");r.setArrivalAlert(enabled);return serializer.toDTO(r);}
    public ReservationDTO sharing(Long id,boolean enabled,String email) {Reservation r=lockedOwn(id,email);if(!"BOARDED".equals(r.getStatus())||!Set.of("BOARDING","IN_PROGRESS").contains(r.getTrip().getStatus()))throw new BadRequestException("Location sharing is available only while boarded on an active trip");r.setShareLocation(enabled);if(!enabled)r.clearPassengerLocation();return serializer.toDTO(r);}
    public void passengerLocation(Long id,double lat,double lng,String email) {Reservation r=lockedOwn(id,email);if(!r.isShareLocation()||!"BOARDED".equals(r.getStatus())||!Set.of("BOARDING","IN_PROGRESS").contains(r.getTrip().getStatus()))throw new AccessDeniedException("Location sharing is disabled");if(!Double.isFinite(lat)||!Double.isFinite(lng)||lat < -90||lat >90||lng < -180||lng>180)throw new BadRequestException("Invalid coordinates");r.updatePassengerLocation(lat,lng);}
    private void operator(Trip t,String email) {
        User user=actor(email);
        if(!"ADMIN".equals(user.getRole()) && !("DRIVER".equals(user.getRole()) && t.getBus()!=null && t.getBus().getDriver()!=null && t.getBus().getDriver().getId().equals(user.getId()))) throw new AccessDeniedException("Only the assigned driver or admin can operate this trip");
    }
    public record PassengerPosition(Long reservationId,Double latitude,Double longitude,LocalDateTime timestamp) {}
    public List<PassengerPosition> passengerPositions(Long tripId,String email) {
        Trip trip=lock(tripId);operator(trip,email);expire(trip);
        return entries(trip).stream().filter(r->r.isShareLocation() && "BOARDED".equals(r.getStatus()) && r.getPassengerLocationAt()!=null && r.getPassengerLocationAt().isAfter(LocalDateTime.now().minusSeconds(60)))
            .map(r->new PassengerPosition(r.getId(),r.getPassengerLatitude(),r.getPassengerLongitude(),r.getPassengerLocationAt())).toList();
    }
    public TripDTO state(Long id,String status,String email,TripService tripService) {
        Trip trip=lock(id);operator(trip,email);
        TripDTO dto=tripService.updateTripStatus(id,status);expire(trip);return dto;
    }
    public BusLocationDTO gps(Long id,double latitude,double longitude,Double speed,String email) {
        Trip trip=lock(id);operator(trip,email);
        if(!Set.of("BOARDING","IN_PROGRESS").contains(trip.getStatus())) throw new BadRequestException("Open boarding before reporting GPS");
        BusLocationDTO location=new BusLocationDTO();location.setBusId(trip.getBus().getId());location.setTripId(id);
        location.setLatitude(latitude);location.setLongitude(longitude);location.setTimestamp(LocalDateTime.now());
        location.setSpeedKmh(speed);location.setSource("DRIVER_GPS");return locations.processLocation(location);
    }
    public ReservationDTO punch(Long tripId,String studentId,String operatorEmail) {
        User operator=actor(operatorEmail);Trip t=lock(tripId);expire(t);
        if(!"ADMIN".equals(operator.getRole()) && !("DRIVER".equals(operator.getRole())&&t.getBus().getDriver()!=null&&t.getBus().getDriver().getId().equals(operator.getId())))throw new AccessDeniedException("Only the assigned driver or an administrator can confirm ID punches");
        if(!Set.of("BOARDING","IN_PROGRESS").contains(t.getStatus()))throw new BadRequestException("Boarding has not opened");
        User student=users.findByUniversityId(studentId.replaceAll("\\s", "")).orElseThrow(()->new BadRequestException("Student ID not registered"));
        Reservation r=reservations.findByUserAndTrip(student,t).orElseThrow(()->new BadRequestException("No reservation for this student on this trip"));
        entityManager.refresh(r);
        if(!student.isEnabled()||!"CONFIRMED".equals(r.getStatus()))throw new BadRequestException("An active confirmed reservation is required; this card may already be punched");
        r.setStatus("BOARDED");r.setBoardedAt(LocalDateTime.now());
        activity.save(new AdminActivity(operator.getId(),"ID_PUNCH_CONFIRMED",r.getId(),tripId,null));
        notifications.createReservationNotification(student.getId(),"ID card punched. You have boarded "+t.getBus().getNumber()+".");return serializer.toDTO(r);
    }
}
