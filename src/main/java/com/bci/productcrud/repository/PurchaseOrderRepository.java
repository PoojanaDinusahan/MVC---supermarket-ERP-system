package com.bci.productcrud.repository;

import com.bci.productcrud.model.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    
    Optional<PurchaseOrder> findByPoNumber(String poNumber);

    @Query("SELECT COUNT(po) FROM PurchaseOrder po")
    long countAllOrders();
}
