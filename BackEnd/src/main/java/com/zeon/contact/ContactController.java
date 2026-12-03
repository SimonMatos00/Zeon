package com.zeon.contact;

import com.zeon.contact.ContactDtos.IdeaCreated;
import com.zeon.contact.ContactDtos.IdeaRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContactController {

    private final ContactService service;

    public ContactController(ContactService service) {
        this.service = service;
    }

    /** Exige login: o principal da autenticação é o id do usuário (ver JwtAuthenticationFilter). */
    @PostMapping("/api/contact")
    public ResponseEntity<IdeaCreated> submit(Authentication authentication,
                                              @Valid @RequestBody IdeaRequest request) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED).body(service.submit(userId, request));
    }
}
