package com.bci.productcrud.service;

import com.bci.productcrud.model.*;
import com.bci.productcrud.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class GoodsReceivedNoteServiceImpl implements GoodsReceivedNoteService {

    private final GoodsReceivedNoteRepository grnRepository;
    private final PurchaseOrderRepository poRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;

    public GoodsReceivedNoteServiceImpl(GoodsReceivedNoteRepository grnRepository,
                                       PurchaseOrderRepository poRepository,
                                       SupplierRepository supplierRepository,
                                       ProductRepository productRepository) {
        this.grnRepository = grnRepository;
        this.poRepository = poRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
    }

    @Override
    public GoodsReceivedNote create(GoodsReceivedNote grn) {
        // Resolve Supplier
        Supplier supplier = supplierRepository.findById(grn.getSupplier().getId())
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found with id: " + grn.getSupplier().getId()));
        grn.setSupplier(supplier);

        // Resolve Purchase Order (if linked)
        if (grn.getPurchaseOrder() != null && grn.getPurchaseOrder().getId() != null) {
            PurchaseOrder po = poRepository.findById(grn.getPurchaseOrder().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Purchase Order not found with id: " + grn.getPurchaseOrder().getId()));
            po.setStatus("COMPLETED");
            grn.setPurchaseOrder(po);
        }

        // Generate GRN number
        long nextId = grnRepository.countAllGrns() + 1;
        grn.setGrnNumber(String.format("GRN-%05d", nextId));

        // Link items, resolve products, and update product inventory (quantities)
        for (GoodsReceivedNoteItem item : grn.getItems()) {
            item.setGoodsReceivedNote(grn);
            Product product = productRepository.findById(item.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + item.getProduct().getId()));
            
            // Auto update stock level
            product.setQuantity(product.getQuantity() + item.getQuantityReceived());
            productRepository.save(product);

            item.setProduct(product);
        }

        return grnRepository.save(grn);
    }

    @Override
    @Transactional(readOnly = true)
    public List<GoodsReceivedNote> findAll() {
        return grnRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public GoodsReceivedNote findById(Long id) {
        return grnRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("GRN not found with id: " + id));
    }
}
