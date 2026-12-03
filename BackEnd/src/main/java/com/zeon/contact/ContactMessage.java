package com.zeon.contact;

import com.zeon.common.Times;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Ideia enviada pela seção "Vamos conversar". */
@Entity
@Table(name = "contact_message")
public class ContactMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @ElementCollection
    @CollectionTable(name = "contact_message_service", joinColumns = @JoinColumn(name = "message_id"))
    @OrderColumn(name = "position")
    @Column(name = "service_name", length = 60)
    private List<String> services = new ArrayList<>();

    @Column(nullable = false, length = 2000)
    private String message;

    @Column(nullable = false)
    private Instant createdAt;

    protected ContactMessage() {}

    public ContactMessage(Long userId, List<String> services, String message) {
        this.userId = userId;
        this.services = new ArrayList<>(services);
        this.message = message;
        this.createdAt = Times.now();
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public List<String> getServices() { return services; }
    public String getMessage() { return message; }
    public Instant getCreatedAt() { return createdAt; }
}
