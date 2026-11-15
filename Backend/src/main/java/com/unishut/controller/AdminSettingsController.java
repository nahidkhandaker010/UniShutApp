package com.unishut.controller;

import com.unishut.model.AdminActivity;
import com.unishut.repository.AdminActivityRepository;
import com.unishut.service.JourneyService;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminSettingsController {
    private final AdminActivityRepository activity;
    public AdminSettingsController(AdminActivityRepository activity) { this.activity = activity; }

    @GetMapping("/activity")
    public List<AdminActivity> activity() {
        return activity.findAllByOrderByIdDesc(PageRequest.of(0, 50));
    }

    @GetMapping("/booking-rules")
    public Map<String, Integer> rules() {
        return Map.of("holdMinutes", JourneyService.HOLD_MINUTES, "offerSeconds", JourneyService.OFFER_SECONDS,
                "cancellationMinutes", JourneyService.CANCELLATION_MINUTES);
    }
}
