package com.zeon.team;

import com.zeon.common.Times;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "team_member")
public class TeamMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(nullable = false, length = 40)
    private String role;

    @Column(nullable = false, length = 500)
    private String photoUrl;

    /** Texto curto embaixo do nome no carrossel "Quem está por trás da Zeon". Opcional. */
    @Column(length = 300)
    private String description;

    /** Foto de fundo em tela cheia (paisagem). Opcional: sem ela, o site usa a própria foto. */
    @Column(length = 500)
    private String backgroundUrl;

    /** Texto curto na lateral esquerda do carrossel. Opcional; quebras de linha são mantidas. */
    @Column(length = 200)
    private String leftText;

    /** Texto curto na lateral direita do carrossel. Opcional; quebras de linha são mantidas. */
    @Column(length = 200)
    private String rightText;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    protected TeamMember() {}

    public TeamMember(String name, String role, String photoUrl, String description,
                      String backgroundUrl, String leftText, String rightText,
                      boolean published, int sortOrder) {
        this.name = name;
        this.role = role;
        this.photoUrl = photoUrl;
        this.description = description;
        this.backgroundUrl = backgroundUrl;
        this.leftText = leftText;
        this.rightText = rightText;
        this.published = published;
        this.sortOrder = sortOrder;
        this.createdAt = Times.now();
        this.updatedAt = this.createdAt;
    }

    public void update(String name, String role, String photoUrl, String description,
                       String backgroundUrl, String leftText, String rightText, boolean published) {
        this.name = name;
        this.role = role;
        this.photoUrl = photoUrl;
        this.description = description;
        this.backgroundUrl = backgroundUrl;
        this.leftText = leftText;
        this.rightText = rightText;
        this.published = published;
        this.updatedAt = Times.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getRole() { return role; }
    public String getPhotoUrl() { return photoUrl; }
    public String getDescription() { return description; }
    public String getBackgroundUrl() { return backgroundUrl; }
    public String getLeftText() { return leftText; }
    public String getRightText() { return rightText; }
    public boolean isPublished() { return published; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
