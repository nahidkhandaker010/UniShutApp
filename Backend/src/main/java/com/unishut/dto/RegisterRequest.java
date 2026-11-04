package com.unishut.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Public student registration details; an ID photo is sent as a separate multipart part. */
public class RegisterRequest {

    /**
     * User's full name.
     */
    @NotBlank(message = "Name is required")
    @Size(
            min = 2,
            max = 100,
            message = "Name must be between 2 and 100 characters"
    )
    private String name;


    /**
     * User's email address.
     */
    @NotBlank(message = "Email is required")
    @Email(message = "Please provide a valid email address")
    @Size(
            max = 150,
            message = "Email must not exceed 150 characters"
    )
    private String email;


    /**
     * Password for the new account.
     */
    @NotBlank(message = "Password is required")
    @Size(
            min = 8,
            max = 100,
            message = "Password must be between 8 and 100 characters"
    )
    @Pattern(regexp = "(?s)(?=.*[A-Z])(?=.*[0-9]).{8,100}", message = "Use 8+ characters, an uppercase letter and a number")
    private String password;


    /**
     * Account role.
     *
     * Allowed values:
     *
     * STUDENT
     * DRIVER
     *
     * ADMIN registration is intentionally not accepted
     * through this request.
     */
    @NotBlank(message = "Role is required")
    @Pattern(
            regexp = "STUDENT",
            message = "Public registration is for students only"
    )
    private String role;


    /**
     * University ID.
     *
     * Required for students.
     *
     * For drivers this field may be null.
     */
    @Size(
            max = 50,
            message = "University ID must not exceed 50 characters"
    )
    private String universityId;

    @AssertTrue(message = "Please agree to the queue rules")
    private boolean queueRulesAccepted;
    @JsonIgnore
    private byte[] idCard;
    public boolean isQueueRulesAccepted() { return queueRulesAccepted; }
    public void setQueueRulesAccepted(boolean value) { queueRulesAccepted = value; }
    public byte[] getIdCard() { return idCard; }
    public void setIdCard(byte[] value) { idCard = value; }


    /**
     * Required by Jackson.
     */
    public RegisterRequest() {
    }


    /**
     * Constructor for convenient programmatic use.
     */
    public RegisterRequest(
            String name,
            String email,
            String password,
            String role,
            String universityId
    ) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.universityId = universityId;
    }


    public String getName() {
        return name;
    }


    public void setName(String name) {
        this.name = name;
    }


    public String getEmail() {
        return email;
    }


    public void setEmail(String email) {
        this.email = email;
    }


    public String getPassword() {
        return password;
    }


    public void setPassword(String password) {
        this.password = password;
    }


    public String getRole() {
        return role;
    }


    public void setRole(String role) {
        this.role = role;
    }


    public String getUniversityId() {
        return universityId;
    }


    public void setUniversityId(String universityId) {
        this.universityId = universityId;
    }
}