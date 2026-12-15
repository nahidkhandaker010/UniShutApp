package com.unishut.controller;
import com.unishut.model.ShuttleSettings;
import com.unishut.service.ShuttleSettingsService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/shuttle-settings")
public class ShuttleSettingsController {
    private final ShuttleSettingsService settings;
    public ShuttleSettingsController(ShuttleSettingsService settings) { this.settings = settings; }
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ShuttleSettings get() { return settings.get(); }
    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ShuttleSettings save(@RequestBody ShuttleSettings value) { return settings.save(value); }
}
