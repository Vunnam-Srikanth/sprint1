package com.paypilot.service;


import com.paypilot.entity.Bill;

import java.util.List;

/** Service interface for Bill business methods. */
public interface BillServiceImpl {

	/** Gets all bills. */
    List<Bill> getAllBills();

    /** Gets bill by id. */
    Bill getBillById(Long id);

    /** Creates a new bill. */
    Bill createBill(Bill bill);

    /** Updates an existing bill. */
    Bill updateBill(Long id, Bill bill);

    /** Deletes bill by id. */
    void deleteBill(Long id);

}
 