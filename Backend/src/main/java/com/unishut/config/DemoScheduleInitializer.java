package com.unishut.config;

import com.unishut.model.*;
import com.unishut.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.util.List;

/** Development-only schedules, with no fake passengers, occupancy or GPS. */
@Component
@Profile("dev")
@ConditionalOnProperty(name="unishut.demo-data.enabled",havingValue="true")
public class DemoScheduleInitializer implements CommandLineRunner {
    private final BusRepository buses;private final RouteRepository routes;private final TripRepository trips;
    public DemoScheduleInitializer(BusRepository buses,RouteRepository routes,TripRepository trips){this.buses=buses;this.routes=routes;this.trips=trips;}
    @Override @Transactional public void run(String... args) {
        // Never replace an operator's existing future schedule or a student's booking.
        if(trips.findAll().stream().anyMatch(t->List.of("SCHEDULED","BOARDING").contains(t.getStatus())&&t.getStartTime().isAfter(LocalDateTime.now())))return;
        String[] destinations={"Dhanmondi","Uttara (House Building)","Mirpur 10","Notun Bazar Loop","Motijheel"};
        String[][] stops={{"Main Campus","Notun Bazar","Dhanmondi"},{"Main Campus","Kuril Flyover","Uttara (House Building)"},{"Main Campus","Aftab Nagar","Mirpur 10"},{"Notun Bazar","Main Campus","Notun Bazar"},{"Kuril Flyover","Main Campus","Motijheel"}};
        int[] hours={8,8,8,13,17},minutes={0,15,30,15,10};
        LocalDate date=LocalDate.now().plusDays(1);
        for(int i=0;i<destinations.length;i++) {
            final int number=i+1;final String destination=destinations[i];final List<String> routeStops=List.of(stops[i]);
            Bus bus=buses.findByNumber("DEMO Shuttle "+String.format("%02d",number)).orElseGet(()->{
                Bus b=new Bus();b.setNumber("DEMO Shuttle "+String.format("%02d",number));b.setPlate("DEMO-UIU-"+number);b.setCapacity(28);b.setStatus("ACTIVE");return buses.save(b);
            });
            Route route=routes.findByName("[Demo] Campus → "+destination).orElseGet(()->{
                Route r=new Route();r.setName("[Demo] Campus → "+destination);r.setOrigin("Campus");r.setDestination(destination);r.setStops(routeStops);r.setDistanceKm(5.0+number*2);return routes.save(r);
            });
            Trip trip=new Trip();trip.setBus(bus);trip.setRoute(route);trip.setStartTime(date.atTime(hours[i],minutes[i]));trip.setStatus("SCHEDULED");trips.save(trip);
        }
    }
}
