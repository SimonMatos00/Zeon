package com.zeon.content;

import com.zeon.common.Text;
import com.zeon.content.ContentDtos.AboutDto;
import com.zeon.content.ContentDtos.ContentResponse;
import com.zeon.content.ContentDtos.EntryDto;
import com.zeon.content.ContentDtos.HeroDto;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContentService {

    private final SiteContentRepository repository;

    public ContentService(SiteContentRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public ContentResponse getPublic() {
        SiteContent content = load();
        return new ContentResponse(entryOf(content), heroOf(content), aboutOf(content), content.getUpdatedAt());
    }

    @Transactional
    public EntryDto updateEntry(EntryDto dto) {
        SiteContent content = load();
        content.setTagline(dto.tagline().trim());
        content.setSideLine1(dto.sideLines().get(0).trim());
        content.setSideLine2(dto.sideLines().get(1).trim());
        return entryOf(save(content));
    }

    @Transactional
    public HeroDto updateHero(HeroDto dto) {
        SiteContent content = load();
        content.setHeroVideoUrl(dto.videoUrl().trim());
        content.setHeroPosterUrl(Text.blankToNull(dto.posterUrl()));
        return heroOf(save(content));
    }

    @Transactional
    public AboutDto updateAbout(AboutDto dto) {
        SiteContent content = load();
        content.setAboutIntro(dto.intro().trim());
        content.setAboutWhatWeDo(dto.whatWeDo().trim());
        content.setAboutTeam(dto.team().trim());
        content.setAboutManifesto(dto.manifesto().trim());
        return aboutOf(save(content));
    }

    private SiteContent load() {
        return repository.findById(SiteContent.SINGLETON_ID).orElseGet(SiteContent::new);
    }

    private SiteContent save(SiteContent content) {
        content.touch();
        return repository.save(content);
    }

    private static EntryDto entryOf(SiteContent c) {
        return new EntryDto(c.getTagline(), List.of(c.getSideLine1(), c.getSideLine2()));
    }

    private static HeroDto heroOf(SiteContent c) {
        return new HeroDto(c.getHeroVideoUrl(), c.getHeroPosterUrl());
    }

    private static AboutDto aboutOf(SiteContent c) {
        return new AboutDto(c.getAboutIntro(), c.getAboutWhatWeDo(), c.getAboutTeam(), c.getAboutManifesto());
    }
}
