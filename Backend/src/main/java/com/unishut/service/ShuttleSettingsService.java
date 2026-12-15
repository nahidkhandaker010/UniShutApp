package com.unishut.service;
import com.unishut.model.ShuttleSettings;
import com.unishut.repository.ShuttleSettingsRepository;
import com.unishut.exception.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShuttleSettingsService {
    private final ShuttleSettingsRepository repository;
    public ShuttleSettingsService(ShuttleSettingsRepository repository) { this.repository = repository; }
    public ShuttleSettings get() { return repository.findById(1L).orElseGet(ShuttleSettings::new); }
    @Transactional
    public ShuttleSettings save(ShuttleSettings value) {
        if(value.boardingExpiryMinutes < 1 || value.boardingExpiryMinutes > 1440
            || value.afternoonStartHour < 1 || value.afternoonStartHour > 22
            || value.eveningStartHour <= value.afternoonStartHour || value.eveningStartHour > 23)
            throw new BadRequestException("Expiry must be 1–1440 minutes; afternoon and evening hours must be ordered within the day.");
        value.id = 1L;
        return repository.save(value);
    }
}
