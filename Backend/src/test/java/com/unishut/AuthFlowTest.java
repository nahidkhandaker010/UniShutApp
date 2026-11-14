package com.unishut;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"unishut.frontend.enabled=false","unishut.demo-data.enabled=false", "unishut.gps.enabled=false", "unishut.journeys.scheduler-enabled=false", "spring.datasource.url=jdbc:h2:mem:auth_test;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
class AuthFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    private MockMultipartFile registration(String email, String id, String role, boolean accepted) throws Exception {
        return new MockMultipartFile("registration", "registration.json", "application/json", mapper.writeValueAsBytes(Map.of(
                "name", "Test Student", "email", email, "universityId", id, "password", "Student123!", "role", role, "queueRulesAccepted", accepted)));
    }
    private MockMultipartFile card() throws Exception {
        var out = new ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", out);
        return new MockMultipartFile("idCard", "card.png", "image/png", out.toByteArray());
    }
    private JsonNode login(String identifier, String role, boolean remember) throws Exception {
        String response = mvc.perform(post("/auth/login").contentType("application/json").content(mapper.writeValueAsBytes(Map.of(
                "email", identifier, "password", "Student123!", "role", role, "rememberMe", remember))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return mapper.readTree(response);
    }
    private JsonNode claims(JsonNode response) throws Exception {
        return mapper.readTree(java.util.Base64.getUrlDecoder().decode(response.get("token").asText().split("\\.")[1]));
    }
    @Test void registrationReturnsUsableSessionAndSupportsIdEmailAndRememberMe() throws Exception {
        String response = mvc.perform(multipart("/auth/register").file(registration("student1@uiu.ac.bd", "011221063", "STUDENT", true)).file(card()))
                .andExpect(status().isCreated()).andExpect(jsonPath("user.role").value("STUDENT"))
                .andExpect(jsonPath("user.password").doesNotExist()).andExpect(jsonPath("user.idCard").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        String token = mapper.readTree(response).get("token").asText();
        mvc.perform(get("/users/me").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        JsonNode standard = claims(login("011 221 063", "STUDENT", false));
        JsonNode remembered = claims(login("STUDENT1@UIU.AC.BD", "STUDENT", true));
        assertEquals(86400L, standard.get("exp").asLong() - standard.get("iat").asLong());
        assertEquals(30L * 86400, remembered.get("exp").asLong() - remembered.get("iat").asLong());
        mvc.perform(post("/auth/login").contentType("application/json").content("{\"email\":\"011221063\",\"password\":\"Student123!\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/auth/register").file(registration("student1@uiu.ac.bd", "011221063", "STUDENT", true)).file(card()))
                .andExpect(status().isBadRequest());
    }
    @Test void rejectsNonCampusEmail() throws Exception {
        mvc.perform(multipart("/auth/register").file(registration("test@example.com", "011221064", "STUDENT", true)).file(card()))
                .andExpect(status().isBadRequest());
    }
    @Test void rejectsPublicDriverRegistrationAndMissingAgreement() throws Exception {
        mvc.perform(multipart("/auth/register").file(registration("driver@uiu.ac.bd", "011221065", "DRIVER", true)).file(card()))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/auth/register").file(registration("student2@uiu.ac.bd", "011221065", "STUDENT", false)).file(card()))
                .andExpect(status().isBadRequest());
    }
    @Test void rejectsDisguisedOrOversizedIdFiles() throws Exception {
        mvc.perform(multipart("/auth/register").file(registration("student3@uiu.ac.bd", "011221066", "STUDENT", true))
                .file(new MockMultipartFile("idCard", "card.png", "image/png", "not an image".getBytes())))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/auth/register").file(registration("student3@uiu.ac.bd", "011221066", "STUDENT", true))
                .file(new MockMultipartFile("idCard", "card.png", "image/png", new byte[2 * 1024 * 1024 + 1])))
                .andExpect(status().isBadRequest());
    }
    @Test void rejectsMissingIdAndInvalidIdFormat() throws Exception {
        mvc.perform(multipart("/auth/register").file(registration("student4@uiu.ac.bd", "011221067", "STUDENT", true)))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/auth/register").file(registration("student4@uiu.ac.bd", "abc", "STUDENT", true)).file(card()))
                .andExpect(status().isBadRequest());
    }

    @Test void driverCanSignInOnlyAfterAdminApprovesApplication() throws Exception {
        String email = "approval-test@uiu.ac.bd";
        var application = new MockMultipartFile("application", "application.json", "application/json",
                mapper.writeValueAsBytes(Map.of("name", "Test Driver", "staffId", "UIU-DRV-TEST", "email", email,
                        "mobile", "1712345678", "pin", "5678", "password", "Student123!", "agreed", true)));
        mvc.perform(multipart("/auth/driver-applications").file(application).file(card()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"));
        byte[] driverLogin = mapper.writeValueAsBytes(Map.of("email", email, "password", "Student123!", "role", "DRIVER"));
        mvc.perform(post("/auth/login").contentType("application/json").content(driverLogin)).andExpect(status().isBadRequest());
        String admin = mvc.perform(post("/auth/login").contentType("application/json")
                .content(mapper.writeValueAsBytes(Map.of("email", "admin@unishut.com", "password", "Admin1234", "role", "ADMIN"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String auth = "Bearer " + mapper.readTree(admin).get("token").asText();
        String endpoint = "/admin/driver-applications";
        mvc.perform(get(endpoint)).andExpect(status().isForbidden());
        var response = mvc.perform(get(endpoint).header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].passwordHash").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(response).get(0).get("id").asLong();
        mvc.perform(get(endpoint + "/" + id + "/photo").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(post(endpoint + "/" + id + "/approve").header("Authorization", auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED"));
        mvc.perform(post("/auth/login").contentType("application/json").content(driverLogin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value("DRIVER"));
        mvc.perform(post(endpoint + "/" + id + "/approve").header("Authorization", auth))
                .andExpect(status().isBadRequest());
    }

    @Test void onlyExistingAdminCanRegisterAnotherAdmin() throws Exception {
        String endpoint = "/admin/accounts";
        String email = "new-admin@example.com";
        String password = "TestAdmin123!";
        byte[] request = mapper.writeValueAsBytes(Map.of("name", "Test Admin", "email", email, "password", password));
        mvc.perform(post(endpoint).contentType("application/json").content(request)).andExpect(status().isForbidden());
        String result = mvc.perform(post("/auth/login").contentType("application/json").content(mapper.writeValueAsBytes(Map.of(
                "email", "admin@unishut.com", "password", "Admin1234", "role", "ADMIN"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String auth = "Bearer " + mapper.readTree(result).get("token").asText();
        mvc.perform(post(endpoint).header("Authorization", auth).contentType("application/json").content(request))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("ADMIN")).andExpect(jsonPath("$.password").doesNotExist());
        mvc.perform(post(endpoint).header("Authorization", auth).contentType("application/json").content(request))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/auth/login").contentType("application/json").content(mapper.writeValueAsBytes(Map.of(
                "email", email, "password", password, "role", "ADMIN"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value("ADMIN"));
    }
}
