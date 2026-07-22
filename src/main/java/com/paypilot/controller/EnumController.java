package com.paypilot.controller;

import com.paypilot.entity.Category;
import com.paypilot.entity.Frequency;
import com.paypilot.entity.PaymentMethod;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
* Controller class for providing enum values to the frontend.
* <p>This controller exposes APIs to fetch:
* <ul>
*   <li>Category values</li>
*   <li>Frequency values</li>
*   <li>Payment method values</li>
* </ul>
* <p>These values can be used by the frontend to populate dropdowns.
*/

@RestController
@CrossOrigin(origins = "http://localhost:4200")

public class EnumController {
    /**
     * Returns all available category values.
     * @return array of category enum values
     */

    @GetMapping("/api/categories")
     public Category[] getCategories() {
        System.out.println("Categories fetched");
        return Category.values();
    }

    /**
     * Returns all available frequency values.
     * @return array of frequency enum values
     */

    @GetMapping("/api/frequencies")
    public Frequency[] getFrequencies() {
        System.out.println("Frequencies fetched");
        return Frequency.values();
    }

    /**
     * Returns all available payment method values.
     * @return array of payment method enum values
     */

    @GetMapping("/api/payment-methods")
    public PaymentMethod[] getPaymentMethods() {
        System.out.println("Payment methods fetched");
        return PaymentMethod.values();
    }
}
 