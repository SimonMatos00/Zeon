package com.zeon.portfolio;

import com.zeon.common.ApiException;
import com.zeon.common.Reordering;
import com.zeon.common.Text;
import com.zeon.portfolio.PortfolioDtos.ItemRequest;
import com.zeon.portfolio.PortfolioDtos.ItemResponse;
import java.time.Year;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PortfolioService {

    private static final int MIN_YEAR = 2000;
    private static final Pattern HEX_COLOR = Pattern.compile("^#[0-9A-Fa-f]{6}$");
    private static final Pattern DURATION = Pattern.compile("^\\d{1,2}:[0-5]\\d$");

    private final PortfolioItemRepository repository;

    public PortfolioService(PortfolioItemRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> listPublic(String categoryPath) {
        PortfolioCategory category = parse(categoryPath);
        return repository.findByCategoryAndPublishedTrueOrderBySortOrderAsc(category).stream()
                .map(i -> ItemResponse.of(i, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> listAll(String categoryPath) {
        PortfolioCategory category = parse(categoryPath);
        return repository.findByCategoryOrderBySortOrderAsc(category).stream()
                .map(i -> ItemResponse.of(i, true))
                .toList();
    }

    @Transactional
    public ItemResponse create(String categoryPath, ItemRequest request) {
        PortfolioCategory category = parse(categoryPath);
        PortfolioItem item = new PortfolioItem(category);
        item.setSortOrder(repository.findTopByCategoryOrderBySortOrderDesc(category)
                .map(i -> i.getSortOrder() + 1)
                .orElse(1));
        apply(item, request);
        return ItemResponse.of(repository.save(item), true);
    }

    @Transactional
    public ItemResponse update(String categoryPath, Long id, ItemRequest request) {
        PortfolioItem item = find(parse(categoryPath), id);
        apply(item, request);
        return ItemResponse.of(item, true);
    }

    @Transactional
    public void delete(String categoryPath, Long id) {
        repository.delete(find(parse(categoryPath), id));
    }

    @Transactional
    public List<ItemResponse> reorder(String categoryPath, List<Long> ids) {
        PortfolioCategory category = parse(categoryPath);
        List<PortfolioItem> all = repository.findByCategoryOrderBySortOrderAsc(category);
        Reordering.apply(all, ids, PortfolioItem::getId, PortfolioItem::setSortOrder);
        return all.stream()
                .sorted(Comparator.comparingInt(PortfolioItem::getSortOrder))
                .map(i -> ItemResponse.of(i, true))
                .toList();
    }

    /**
     * Valida tudo antes de mexer no item. Campos de outras categorias são
     * zerados, para que a resposta traga só o que a categoria usa.
     */
    private void apply(PortfolioItem item, ItemRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();

        int maxYear = Year.now().getValue() + 1;
        if (request.year() < MIN_YEAR || request.year() > maxYear) {
            errors.put("year", "Use um ano entre " + MIN_YEAR + " e " + maxYear + ".");
        }

        String imageUrl = null;
        String coverUrl = null;
        String siteUrl = null;
        String duration = null;
        List<String> palette = new ArrayList<>();
        List<String> imageUrls = new ArrayList<>();
        String videoUrl = Text.blankToNull(request.videoUrl());

        switch (item.getCategory()) {
            case DESIGN -> {
                palette = Text.trimmed(request.palette());
                boolean validPalette = palette.size() == 2
                        && palette.stream().allMatch(c -> HEX_COLOR.matcher(c).matches());
                if (!validPalette) {
                    errors.put("palette", "Use exatamente 2 cores no formato #RRGGBB.");
                }
                imageUrl = Text.blankToNull(request.imageUrl());
            }
            case WEB -> {
                coverUrl = Text.blankToNull(request.coverUrl());
                if (coverUrl == null) {
                    errors.put("coverUrl", "Envie a capa do projeto.");
                }
                imageUrls = Text.trimmed(request.imageUrls());
                siteUrl = Text.blankToNull(request.siteUrl());
            }
            case VIDEO -> {
                coverUrl = Text.blankToNull(request.coverUrl());
                if (coverUrl == null) {
                    errors.put("coverUrl", "Envie a capa do vídeo.");
                }
                duration = Text.blankToNull(request.duration());
                if (duration == null || !DURATION.matcher(duration).matches()) {
                    errors.put("duration", "Use o formato m:ss, por exemplo 1:42.");
                }
            }
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        item.setTitle(request.title().trim());
        item.setType(request.type().trim());
        item.setYear(request.year());
        item.setDescription(request.description().trim());
        item.setTags(Text.trimmed(request.tags()));
        item.setPublished(Boolean.TRUE.equals(request.published()));
        item.setImageUrl(imageUrl);
        item.setPalette(palette);
        item.setCoverUrl(coverUrl);
        item.setImageUrls(imageUrls);
        item.setVideoUrl(videoUrl);
        item.setSiteUrl(siteUrl);
        item.setDuration(duration);
        item.touch();
    }

    private PortfolioItem find(PortfolioCategory category, Long id) {
        return repository.findByCategoryAndId(category, id)
                .orElseThrow(() -> ApiException.notFound("Item não encontrado."));
    }

    /** Qualquer valor fora de design, web e video responde 404 (inclusive marketing). */
    static PortfolioCategory parse(String categoryPath) {
        return Arrays.stream(PortfolioCategory.values())
                .filter(c -> c.path().equals(categoryPath))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Categoria não encontrada."));
    }
}
