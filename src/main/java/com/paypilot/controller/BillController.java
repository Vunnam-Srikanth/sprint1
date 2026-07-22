package com.paypilot.controller;

import com.paypilot.entity.Bill;
import com.paypilot.entity.Category;
import com.paypilot.service.BillService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/**
* Controller class for handling bill-related API requests.
* <p>This controller provides APIs for:
* <ul>
*   <li>Adding a new bill</li>
*   <li>Fetching all bills</li>
*   <li>Fetching a bill by ID</li>
*   <li>Fetching bills by user ID</li>
*   <li>Fetching bills by category</li>
*   <li>Fetching bills by user ID and category</li>
*   <li>Updating a bill</li>
*   <li>Deleting a bill</li>
* </ul>
* <p>Base URL: /api/bills
*/

@RestController
@RequestMapping("/api/bills")
@CrossOrigin(origins = "http://localhost:4200")
public class BillController {

    /**
     * Service used to handle bill-related business logic.
     */
    @Autowired
    private BillService billService;

   /**
     * Adds a new bill.
     * @param bill the bill details received from the request body
     * @return the saved bill
     */
    @PostMapping
    public ResponseEntity<Bill> addBill(@RequestBody Bill bill) {
        Bill savedBill = billService.addBill(bill);
        return ResponseEntity.ok(savedBill);
    }

   /**
     * Retrieves all bills.
     * @return list of all bills
     */
    @GetMapping
    public ResponseEntity<List<Bill>> getAllBills() {
        return ResponseEntity.ok(billService.getAllBills());
    }
    /**
     * Retrieves a bill by its bill ID.
     * @param id the bill ID
     * @return the bill matching the given ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Bill> getBillById(@PathVariable Long id) {
        return ResponseEntity.ok(billService.getBillById(id));
    }
    /**
     * Retrieves all bills belonging to a specific user.
     * @param userId the user ID
     * @return list of bills for the given user
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Bill>> getBillsByUserId(@PathVariable Long userId) {
        return ResponseEntity.ok(billService.getBillsByUserId(userId));
    }

    /**
     * Retrieves bills by category.
     * @param category the bill category
     * @return list of bills matching the category
     */

    @GetMapping("/category/{category}")
    public ResponseEntity<List<Bill>> getBillsByCategory(@PathVariable Category category) {
        return ResponseEntity.ok(billService.getBillsByCategory(category));
    }

    /**
     * Retrieves bills by user ID and category.
     * @param userId the user ID
     * @param category the bill category
     * @return list of bills for the given user and category
     */

    @GetMapping("/user/{userId}/category/{category}")
    public ResponseEntity<List<Bill>> getBillsByUserIdAndCategory(
            @PathVariable Long userId,
            @PathVariable Category category) {
        return ResponseEntity.ok(billService.getBillsByUserIdAndCategory(userId, category));
    }

    /**
     * Updates an existing bill.
     * @param bill the updated bill details
     * @return the updated bill
     */

    @PutMapping
    public ResponseEntity<Bill> updateBill(@RequestBody Bill bill) {
        Bill updatedBill = billService.updateBill(bill);
        return ResponseEntity.ok(updatedBill);
    }

    /**
     * Deletes a bill by its bill ID.
     * @param id the bill ID
     * @return success message after deletion
     */

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteBill(@PathVariable Long id) {
        billService.deleteBill(id);
        return ResponseEntity.ok("Bill deleted successfully");
    }
}
 