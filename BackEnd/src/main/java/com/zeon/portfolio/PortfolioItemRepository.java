package com.zeon.portfolio;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PortfolioItemRepository extends JpaRepository<PortfolioItem, Long> {

    List<PortfolioItem> findByCategoryAndPublishedTrueOrderBySortOrderAsc(PortfolioCategory category);

    List<PortfolioItem> findByCategoryOrderBySortOrderAsc(PortfolioCategory category);

    Optional<PortfolioItem> findTopByCategoryOrderBySortOrderDesc(PortfolioCategory category);

    Optional<PortfolioItem> findByCategoryAndId(PortfolioCategory category, Long id);
}
