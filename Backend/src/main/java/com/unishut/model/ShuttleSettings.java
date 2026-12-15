package com.unishut.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class ShuttleSettings {
    @Id public Long id = 1L;
    public int boardingExpiryMinutes = 30;
    public int afternoonStartHour = 12;
    public int eveningStartHour = 17;
}
