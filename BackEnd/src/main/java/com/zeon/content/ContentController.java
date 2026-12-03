package com.zeon.content;

import com.zeon.content.ContentDtos.AboutDto;
import com.zeon.content.ContentDtos.ContentResponse;
import com.zeon.content.ContentDtos.EntryDto;
import com.zeon.content.ContentDtos.HeroDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContentController {

    private final ContentService service;

    public ContentController(ContentService service) {
        this.service = service;
    }

    @GetMapping("/api/content")
    public ContentResponse getPublic() {
        return service.getPublic();
    }

    @PutMapping("/api/admin/content/entry")
    public EntryDto updateEntry(@Valid @RequestBody EntryDto dto) {
        return service.updateEntry(dto);
    }

    @PutMapping("/api/admin/content/hero")
    public HeroDto updateHero(@Valid @RequestBody HeroDto dto) {
        return service.updateHero(dto);
    }

    @PutMapping("/api/admin/content/about")
    public AboutDto updateAbout(@Valid @RequestBody AboutDto dto) {
        return service.updateAbout(dto);
    }
}
