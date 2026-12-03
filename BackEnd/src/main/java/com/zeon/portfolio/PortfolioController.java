package com.zeon.portfolio;

import com.zeon.common.ReorderRequest;
import com.zeon.portfolio.PortfolioDtos.ItemRequest;
import com.zeon.portfolio.PortfolioDtos.ItemResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PortfolioController {

    private final PortfolioService service;

    public PortfolioController(PortfolioService service) {
        this.service = service;
    }

    @GetMapping("/api/portfolio/{category}")
    public List<ItemResponse> listPublic(@PathVariable("category") String category) {
        return service.listPublic(category);
    }

    @GetMapping("/api/admin/portfolio/{category}")
    public List<ItemResponse> listAll(@PathVariable("category") String category) {
        return service.listAll(category);
    }

    @PostMapping("/api/admin/portfolio/{category}")
    public ResponseEntity<ItemResponse> create(@PathVariable("category") String category,
                                               @Valid @RequestBody ItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(category, request));
    }

    @PutMapping("/api/admin/portfolio/{category}/order")
    public List<ItemResponse> reorder(@PathVariable("category") String category,
                                      @Valid @RequestBody ReorderRequest request) {
        return service.reorder(category, request.ids());
    }

    @PutMapping("/api/admin/portfolio/{category}/{id}")
    public ItemResponse update(@PathVariable("category") String category,
                               @PathVariable("id") Long id,
                               @Valid @RequestBody ItemRequest request) {
        return service.update(category, id, request);
    }

    @DeleteMapping("/api/admin/portfolio/{category}/{id}")
    public ResponseEntity<Void> delete(@PathVariable("category") String category,
                                       @PathVariable("id") Long id) {
        service.delete(category, id);
        return ResponseEntity.noContent().build();
    }
}
