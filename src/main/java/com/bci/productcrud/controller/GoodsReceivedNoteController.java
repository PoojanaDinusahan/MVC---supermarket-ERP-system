package com.bci.productcrud.controller;

import com.bci.productcrud.model.GoodsReceivedNote;
import com.bci.productcrud.service.GoodsReceivedNoteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/grns")
public class GoodsReceivedNoteController {

    private final GoodsReceivedNoteService grnService;

    public GoodsReceivedNoteController(GoodsReceivedNoteService grnService) {
        this.grnService = grnService;
    }

    @PostMapping
    public ResponseEntity<GoodsReceivedNote> create(@Valid @RequestBody GoodsReceivedNote grn) {
        GoodsReceivedNote created = grnService.create(grn);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<GoodsReceivedNote> findAll() {
        return grnService.findAll();
    }

    @GetMapping("/{id}")
    public GoodsReceivedNote findById(@PathVariable Long id) {
        return grnService.findById(id);
    }
}
