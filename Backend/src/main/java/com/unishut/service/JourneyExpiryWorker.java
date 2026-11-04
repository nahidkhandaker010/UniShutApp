package com.unishut.service;
import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Scheduled;
@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name="unishut.journeys.scheduler-enabled",havingValue="true",matchIfMissing=true)
public class JourneyExpiryWorker {
    private final JourneyService journeys;
    public JourneyExpiryWorker(JourneyService journeys){this.journeys=journeys;}
    @Scheduled(fixedDelay=5000) public void expire(){journeys.sweep();}
}
