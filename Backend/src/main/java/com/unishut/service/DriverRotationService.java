package com.unishut.service;
import com.unishut.model.*;
import com.unishut.repository.*;
import com.unishut.exception.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import java.time.*;
import java.util.*;
@Service public class DriverRotationService {
 @org.springframework.beans.factory.annotation.Autowired private NotificationService notifications;
 private void notifyAssignment(Trip trip,User driver){notifications.createNotification(driver.getId(),"New bus assignment",trip.getBus().getNumber()+" · "+trip.getRoute().getOrigin()+" → "+trip.getRoute().getDestination()+" · Departure "+trip.getStartTime().format(java.time.format.DateTimeFormatter.ofPattern("dd MMM, hh:mm a")),"TRIP");}
 private final DriverRotationRepository settings;private final TripRepository trips;private final UserRepository users;
 public DriverRotationService(DriverRotationRepository s,TripRepository t,UserRepository u){settings=s;trips=t;users=u;}
 public DriverRotation get(){return settings.findById(1L).orElseGet(DriverRotation::new);}
 @Transactional public DriverRotation configure(DriverRotation v){if(v.gapMinutes<1||v.gapMinutes>1440)throw new BadRequestException("Gap must be 1–1440 minutes");v.id=1L;return settings.save(v);}
 public record Assignment(Long tripId,Long driverId,String driverName){}
 @Transactional(readOnly=true) public List<Assignment> assignments(){return trips.findAll().stream().map(t->{User d=t.getAssignedDriver();return new Assignment(t.getId(),d==null?null:d.getId(),d==null?null:d.getName());}).toList();}
 private boolean eligible(User d,Trip target,List<Trip> all,int gap){return all.stream().filter(t->!t.getId().equals(target.getId())&&!"CANCELLED".equals(t.getStatus())).noneMatch(t->{User driver=t.getAssignedDriver();return driver!=null&&driver.getId().equals(d.getId())&&(Set.of("BOARDING","IN_PROGRESS").contains(t.getStatus())||Math.abs(Duration.between(t.getStartTime(),target.getStartTime()).toMinutes())<gap);});}
 @Transactional public void assign(Long id,Long driverId){
  if(!settings.existsById(1L))settings.saveAndFlush(new DriverRotation());DriverRotation c=settings.lock();
  Trip t=trips.lockById(id).orElseThrow(()->new BadRequestException("Trip not found"));
  User d=users.findById(driverId).orElseThrow(()->new BadRequestException("Driver not found"));
  if(!"SCHEDULED".equals(t.getStatus())||t.getStartTime().isBefore(LocalDateTime.now())||!d.isEnabled()||!"DRIVER".equals(d.getRole())||!eligible(d,t,trips.findAll(),c.gapMinutes))throw new BadRequestException("Driver unavailable for this departure or cycle");
  User previous=t.getRotationDriver();
  t.setAssignedDriver(d);trips.save(t);
  if(previous==null||!previous.getId().equals(d.getId()))notifyAssignment(t,d);
 }
 @Scheduled(fixedDelay=15000) @Transactional public void rotate(){
  if(!get().automatic)return;DriverRotation c=settings.lock();List<Trip> all=trips.findAll();
  List<User> pool=new ArrayList<>(users.findAll().stream().filter(u->u.isEnabled()&&"DRIVER".equals(u.getRole())).toList());
  for(Trip t:all.stream().filter(t->"SCHEDULED".equals(t.getStatus())&&t.getStartTime().isAfter(LocalDateTime.now())&&t.getRotationDriver()==null).sorted(Comparator.comparing(Trip::getStartTime)).toList()){
   Collections.shuffle(pool);pool.stream().filter(d->eligible(d,t,all,c.gapMinutes)).findFirst().ifPresent(d->{t.setAssignedDriver(d);trips.save(t);notifyAssignment(t,d);});
  }
 }
}
