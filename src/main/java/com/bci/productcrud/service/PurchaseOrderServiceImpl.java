package com.bci.productcrud.service;

import com.bci.productcrud.model.Product;
import com.bci.productcrud.model.PurchaseOrder;
import com.bci.productcrud.model.PurchaseOrderItem;
import com.bci.productcrud.model.Supplier;
import com.bci.productcrud.repository.ProductRepository;
import com.bci.productcrud.repository.PurchaseOrderRepository;
import com.bci.productcrud.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class PurchaseOrderServiceImpl implements PurchaseOrderService {

    private final PurchaseOrderRepository poRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;

    public PurchaseOrderServiceImpl(PurchaseOrderRepository poRepository,
                                   SupplierRepository supplierRepository,
                                   ProductRepository productRepository) {
        this.poRepository = poRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
    }

    @Override
    public PurchaseOrder create(PurchaseOrder po) {
        // Resolve Supplier
        Supplier supplier = supplierRepository.findById(po.getSupplier().getId())
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found with id: " + po.getSupplier().getId()));
        po.setSupplier(supplier);

        // Generate PO number
        long nextId = poRepository.countAllOrders() + 1;
        po.setPoNumber(String.format("PO-%05d", nextId));
        po.setStatus("PENDING");

        // Link parent reference in child items & resolve products
        for (PurchaseOrderItem item : po.getItems()) {
            item.setPurchaseOrder(po);
            Product product = productRepository.findById(item.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + item.getProduct().getId()));
            item.setProduct(product);
        }

        return poRepository.save(po);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseOrder> findAll() {
        return poRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrder findById(Long id) {
        return poRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Purchase Order not found with id: " + id));
    }

    @Override
    public PurchaseOrder updateStatus(Long id, String status) {
        PurchaseOrder po = findById(id);
        po.setStatus(status.toUpperCase());
        return poRepository.save(po);
    }

    @Override
    public void delete(Long id) {
        PurchaseOrder po = findById(id);
        if ("COMPLETED".equals(po.getStatus())) {
            throw new IllegalStateException("Cannot delete a completed Purchase Order");
        }
        poRepository.delete(po);
    }
}
