package com.paypilot.service;


import com.paypilot.entity.Bill;
import com.paypilot.entity.Category;
import com.paypilot.repository.BillRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

/**
* Service class for Bill operations.
*/

@Service
public class BillService {

    @Autowired
    private BillRepository billRepository;

    /**
     * Adds a new bill.
     */

    public Bill addBill(Bill bill) {
        return billRepository.save(bill);
    }

    /**
     * Returns all bills.
     */

    public List<Bill> getAllBills() {
        return billRepository.findAll();
    }

    /**
     * Returns bill by ID.
     */

    public Bill getBillById(Long id) {
        return billRepository.findById(id).orElse(null);
    }

    /**
     * Returns bills by user ID.
     */

    public List<Bill> getBillsByUserId(Long userId) {
        return billRepository.findByUserId(userId);
    }

    /**
     * Returns bills by category.
     */

    public List<Bill> getBillsByCategory(Category category) {
        return billRepository.findByCategory(category);
    }

    /**
     * Returns bills by user ID and category.
     */
    public List<Bill> getBillsByUserIdAndCategory(Long userId, Category category) {
        return billRepository.findByUserIdAndCategory(userId, category);
    }

    /**
     * Updates bill details.
     */
    public Bill updateBill(Bill bill) {
        return billRepository.save(bill);
    }

    /**
     * Returns all bills by user ID.
     */
    public List<Bill> getAllBillsByUserId(Long userId) {
        return billRepository.findByUserId(userId);
    }

    /**
     * Deletes bill by ID.
     */

   public void deleteBill(Long id) {
        billRepository.deleteById(id);
    }


    /**
     * Deletes bill by ID.
     * Added for compatibility with ScheduledPaymentService.
     */
    public void deleteBillById(Long id) {
        billRepository.deleteById(id);
    }

}
 