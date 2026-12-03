package com.zeon.user;

import com.zeon.common.Times;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "app_user")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Role role;

    @Column(nullable = false)
    private Instant createdAt;

    /** Dono do site: definido só pela configuração (ZEON_ADMIN_EMAIL). Não pode ser rebaixado. */
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean owner;

    /** Admin que o dono liberou para promover e rebaixar outros admins. */
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean canManageAdmins;

    /** Conta banida: não entra mais e o token que ela já tinha deixa de valer. */
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean banned;

    private Instant bannedAt;

    @Column(length = 200)
    private String banReason;

    protected AppUser() {}

    public AppUser(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = Times.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }

    public boolean isOwner() { return owner; }
    public boolean isCanManageAdmins() { return canManageAdmins; }

    /** O dono sempre pode; os outros só se o dono liberou (e se ainda forem admins). */
    public boolean mayManageAdmins() { return owner || (role == Role.ADMIN && canManageAdmins); }

    public void setRole(Role role) {
        this.role = role;
        if (role != Role.ADMIN) this.canManageAdmins = false;
    }
    public boolean isBanned() { return banned; }
    public Instant getBannedAt() { return bannedAt; }
    public String getBanReason() { return banReason; }

    /** Bane a conta. Quem é banido perde o papel de admin (ao desbanir, volta como usuário comum). */
    public void ban(String reason) {
        this.banned = true;
        this.bannedAt = Times.now();
        this.banReason = reason;
        setRole(Role.USER);
    }

    public void unban() {
        this.banned = false;
        this.bannedAt = null;
        this.banReason = null;
    }

    public void setName(String name) { this.name = name; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public void setOwner(boolean owner) { this.owner = owner; }
    public void setCanManageAdmins(boolean canManageAdmins) { this.canManageAdmins = canManageAdmins; }
}
