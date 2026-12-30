package com.unishut.controller;
import com.unishut.service.DriverRotationService;
import com.unishut.model.DriverRotation;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
@RestController @RequestMapping("/driver-rotation") public class DriverRotationController {
 private final DriverRotationService service;
 public DriverRotationController(DriverRotationService service){this.service=service;}
 @GetMapping @PreAuthorize("hasRole('ADMIN')") public DriverRotation get(){return service.get();}
 @PutMapping @PreAuthorize("hasRole('ADMIN')") public DriverRotation save(@RequestBody DriverRotation v){return service.configure(v);}
 @GetMapping("/assignments") @PreAuthorize("isAuthenticated()") public java.util.List<DriverRotationService.Assignment> assignments(){return service.assignments();}
 public record Assign(Long driverId){}
 @PutMapping("/assignments/{id}") @PreAuthorize("hasRole('ADMIN')") public void assign(@PathVariable Long id,@RequestBody Assign v){service.assign(id,v.driverId());}
}
