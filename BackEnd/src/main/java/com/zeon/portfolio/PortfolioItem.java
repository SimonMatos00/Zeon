package com.zeon.portfolio;

import com.zeon.common.Times;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Item de portfólio das três categorias numa única tabela. Os campos que não
 * pertencem à categoria ficam nulos ou vazios (o service garante isso).
 */
@Entity
@Table(name = "portfolio_item")
public class PortfolioItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PortfolioCategory category;

    @Column(nullable = false, length = 60)
    private String title;

    @Column(nullable = false, length = 30)
    private String type;

    // "year" é palavra reservada no H2: a coluna se chama item_year (o JSON continua "year")
    @Column(name = "item_year", nullable = false)
    private int year;

    @Column(nullable = false, length = 400)
    private String description;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @ElementCollection
    @CollectionTable(name = "portfolio_item_tag", joinColumns = @JoinColumn(name = "item_id"))
    @OrderColumn(name = "position")
    @Column(name = "tag", length = 24)
    private List<String> tags = new ArrayList<>();

    /** Design: imagem do trabalho (opcional). */
    @Column(length = 500)
    private String imageUrl;

    /** Design: exatamente 2 cores #RRGGBB. */
    @ElementCollection
    @CollectionTable(name = "portfolio_item_palette", joinColumns = @JoinColumn(name = "item_id"))
    @OrderColumn(name = "position")
    @Column(name = "color", length = 7)
    private List<String> palette = new ArrayList<>();

    /** Web e vídeo: capa da vitrine. */
    @Column(length = 500)
    private String coverUrl;

    /** Web: capturas de tela (0 a 10). */
    @ElementCollection
    @CollectionTable(name = "portfolio_item_image", joinColumns = @JoinColumn(name = "item_id"))
    @OrderColumn(name = "position")
    @Column(name = "url", length = 500)
    private List<String> imageUrls = new ArrayList<>();

    /** Design, web e vídeo: vídeo opcional. */
    @Column(length = 500)
    private String videoUrl;

    /** Web: site do projeto, começando com https://. */
    @Column(length = 500)
    private String siteUrl;

    /** Vídeo: duração em m:ss ou mm:ss. */
    @Column(length = 5)
    private String duration;

    protected PortfolioItem() {}

    public PortfolioItem(PortfolioCategory category) {
        this.category = category;
        this.createdAt = Times.now();
        this.updatedAt = this.createdAt;
    }

    public void touch() {
        this.updatedAt = Times.now();
    }

    public Long getId() { return id; }
    public PortfolioCategory getCategory() { return category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public int getYear() { return year; }
    public void setYear(int year) { this.year = year; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public List<String> getPalette() { return palette; }
    public void setPalette(List<String> palette) { this.palette = palette; }
    public String getCoverUrl() { return coverUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }
    public List<String> getImageUrls() { return imageUrls; }
    public void setImageUrls(List<String> imageUrls) { this.imageUrls = imageUrls; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getSiteUrl() { return siteUrl; }
    public void setSiteUrl(String siteUrl) { this.siteUrl = siteUrl; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
}
