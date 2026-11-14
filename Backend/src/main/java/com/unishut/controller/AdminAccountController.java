package com.unishut.controller;

import com.unishut.dto.UserDTO;
import com.unishut.exception.BadRequestException;
import com.unishut.model.User;
import com.unishut.repository.UserRepository;
import com.unishut.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;

@RestController
@RequestMapping("/admin/accounts")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAccountController {
    private final UserRepository users;
    private final UserService userService;
    private final PasswordEncoder passwords;

    public AdminAccountController(UserRepository users, UserService userService, PasswordEncoder passwords) {
        this.users = users;
        this.userService = userService;
        this.passwords = passwords;
    }

    public record Registration(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 72) String password) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserDTO create(@Valid @RequestBody Registration request) {
        DriverApplicationController.validatePassword(request.password());
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) throw new BadRequestException("An account already uses this email.");

        User saved;
        try {
            saved = users.saveAndFlush(new User(request.name().trim(), email,
                    passwords.encode(request.password()), "ADMIN", null));
        } catch (DataIntegrityViolationException conflict) {
            throw new BadRequestException("An account already uses this email.");
        }
        return userService.toDTO(saved);
    }
}
