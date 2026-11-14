package com.unishut.controller;

import com.unishut.dto.AuthResponse;
import com.unishut.dto.LoginRequest;
import com.unishut.dto.RegisterRequest;
import com.unishut.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;
import com.unishut.exception.BadRequestException;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST endpoints for authentication.
 *
 * Base URL:
 *
 * /api/auth
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;


    public AuthController(
            AuthService authService
    ) {
        this.authService = authService;
    }


    /**
     * Register a new STUDENT.
     *
     * POST /api/auth/register
     */
    @PostMapping(value = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {

        AuthResponse response =
                authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    @PostMapping(value = "/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AuthResponse> registerWithId(
            @Valid @RequestPart("registration") RegisterRequest request,
            @RequestPart("idCard") MultipartFile idCard) throws IOException {
        request.setIdCard(readIdCard(idCard));
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    static byte[] readIdCard(MultipartFile idCard) throws IOException {
        if (idCard.isEmpty() || idCard.getSize() > 2 * 1024 * 1024) {
            throw new BadRequestException("Upload a JPG or PNG image up to 2 MB");
        }
        byte[] bytes = idCard.getBytes();
        // Decode the content, rather than trusting the supplied filename or MIME type.
        boolean png = bytes.length >= 8 && bytes[0] == (byte)137 && bytes[1] == 80 && bytes[2] == 78 && bytes[3] == 71
                && bytes[4] == 13 && bytes[5] == 10 && bytes[6] == 26 && bytes[7] == 10;
        boolean jpg = bytes.length >= 3 && bytes[0] == (byte)255 && bytes[1] == (byte)216 && bytes[2] == (byte)255;
        if (!png && !jpg) throw new BadRequestException("Upload a valid JPG or PNG image");
        try (var stream = javax.imageio.ImageIO.createImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
            var readers = javax.imageio.ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw new BadRequestException("Upload a valid JPG or PNG image");
            var reader = readers.next();
            try {
                reader.setInput(stream);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels <= 0 || pixels > 20000000) throw new BadRequestException("ID image must be below 20 megapixels");
                if (reader.read(0) == null) throw new BadRequestException("Invalid ID image");
            } finally { reader.dispose(); }
        } catch (IOException error) { throw new BadRequestException("Upload a readable JPG or PNG image"); }
        return bytes;
    }

    /**
     * Login an existing user.
     *
     * POST /api/auth/login
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {

        AuthResponse response =
                authService.login(request);

        return ResponseEntity.ok(response);
    }
}