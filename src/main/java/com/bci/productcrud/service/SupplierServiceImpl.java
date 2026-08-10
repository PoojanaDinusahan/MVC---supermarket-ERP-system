package com.bci.productcrud.service;

import com.bci.productcrud.exception.DuplicateEmailException;
import com.bci.productcrud.exception.SupplierNotFoundException;
import com.bci.productcrud.model.Supplier;
import com.bci.productcrud.repository.ProductRepository;
import com.bci.productcrud.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class SupplierServiceImpl implements SupplierService {

    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;

    public SupplierServiceImpl(SupplierRepository supplierRepository,
                               ProductRepository productRepository) {
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
    }

    @Override
    public Supplier create(Supplier supplier) {
        if (supplierRepository.existsByEmail(supplier.getEmail())) {
            throw new DuplicateEmailException(
                    "A supplier with email " + supplier.getEmail() + " already exists");
        }
        supplier.setId(null);
        return supplierRepository.save(supplier);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Supplier> findAll() {
        return supplierRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Supplier findById(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new SupplierNotFoundException(
                        "Supplier not found with id " + id));
    }

    @Override
    public Supplier update(Long id, Supplier request) {
        Supplier supplier = findById(id);

        supplierRepository.findByEmail(request.getEmail())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateEmailException(
                            "A supplier with email " + request.getEmail() + " already exists");
                });

        supplier.setName(request.getName());
        supplier.setContactPerson(request.getContactPerson());
        supplier.setEmail(request.getEmail());
        supplier.setPhone(request.getPhone());
        supplier.setAddress(request.getAddress());
        return supplierRepository.save(supplier);
    }

    @Override
    public void delete(Long id) {
        Supplier supplier = findById(id);
        if (productRepository.existsBySupplierId(id)) {
            throw new IllegalStateException(
                    "Cannot delete supplier — products are still linked to it. " +
                    "Reassign or remove those products first.");
        }
        supplierRepository.delete(supplier);
    }
}
