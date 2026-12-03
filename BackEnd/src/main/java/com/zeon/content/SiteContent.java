package com.zeon.content;

import com.zeon.common.Times;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Linha única (id = 1) com os textos da entrada, o vídeo do hero e o Sobre nós. */
@Entity
@Table(name = "site_content")
public class SiteContent {

    public static final long SINGLETON_ID = 1L;

    @Id
    private Long id = SINGLETON_ID;

    @Column(length = 120)
    private String tagline = "";

    @Column(length = 80)
    private String sideLine1 = "";

    @Column(length = 80)
    private String sideLine2 = "";

    @Column(length = 500)
    private String heroVideoUrl;

    @Column(length = 500)
    private String heroPosterUrl;

    @Column(length = 1200)
    private String aboutIntro = "";

    @Column(length = 1200)
    private String aboutWhatWeDo = "";

    @Column(length = 1200)
    private String aboutTeam = "";

    @Column(length = 600)
    private String aboutManifesto = "";

    @Column(nullable = false)
    private Instant updatedAt = Times.now();

    public SiteContent() {}

    public void touch() {
        this.updatedAt = Times.now();
    }

    public Long getId() { return id; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getSideLine1() { return sideLine1; }
    public void setSideLine1(String sideLine1) { this.sideLine1 = sideLine1; }
    public String getSideLine2() { return sideLine2; }
    public void setSideLine2(String sideLine2) { this.sideLine2 = sideLine2; }
    public String getHeroVideoUrl() { return heroVideoUrl; }
    public void setHeroVideoUrl(String heroVideoUrl) { this.heroVideoUrl = heroVideoUrl; }
    public String getHeroPosterUrl() { return heroPosterUrl; }
    public void setHeroPosterUrl(String heroPosterUrl) { this.heroPosterUrl = heroPosterUrl; }
    public String getAboutIntro() { return aboutIntro; }
    public void setAboutIntro(String aboutIntro) { this.aboutIntro = aboutIntro; }
    public String getAboutWhatWeDo() { return aboutWhatWeDo; }
    public void setAboutWhatWeDo(String aboutWhatWeDo) { this.aboutWhatWeDo = aboutWhatWeDo; }
    public String getAboutTeam() { return aboutTeam; }
    public void setAboutTeam(String aboutTeam) { this.aboutTeam = aboutTeam; }
    public String getAboutManifesto() { return aboutManifesto; }
    public void setAboutManifesto(String aboutManifesto) { this.aboutManifesto = aboutManifesto; }
    public Instant getUpdatedAt() { return updatedAt; }
}
