package com.zeon.contact;

import com.zeon.common.ApiException;
import com.zeon.common.Text;
import com.zeon.contact.ContactDtos.IdeaCreated;
import com.zeon.contact.ContactDtos.IdeaRequest;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {

    private static final int MIN_MESSAGE = 10;

    private final ContactRepository repository;

    public ContactService(ContactRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public IdeaCreated submit(Long userId, IdeaRequest request) {
        String message = request.message().trim();
        if (message.length() < MIN_MESSAGE) {
            throw ApiException.validation(Map.of(
                    "message", "Conte um pouco mais sobre a sua ideia (pelo menos 10 caracteres)."));
        }
        ContactMessage saved = repository.save(
                new ContactMessage(userId, Text.trimmed(request.services()), message));
        return new IdeaCreated(saved.getId());
    }
}
