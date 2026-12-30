package com.unishut.model;
import jakarta.persistence.*;
@Entity public class DriverRotation {
 @Id public Long id=1L;
 public boolean automatic=false;
 public int gapMinutes=60;
}
