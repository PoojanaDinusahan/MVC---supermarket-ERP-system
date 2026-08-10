package com.bci.productcrud.repository;

import com.bci.productcrud.model.GoodsReceivedNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;

public interface GoodsReceivedNoteRepository extends JpaRepository<GoodsReceivedNote, Long> {
    
    Optional<GoodsReceivedNote> findByGrnNumber(String grnNumber);

    @Query("SELECT COUNT(grn) FROM GoodsReceivedNote grn")
    long countAllGrns();
}
