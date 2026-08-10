package com.bci.productcrud.service;

import com.bci.productcrud.model.PurchaseOrder;
import java.util.List;

public interface PurchaseOrderService {
    
    PurchaseOrder create(PurchaseOrder purchaseOrder);

    List<PurchaseOrder> findAll();

    PurchaseOrder findById(Long id);

    PurchaseOrder updateStatus(Long id, String status);

    void delete(Long id);
}
