package com.paypilot.repository;
 
import com.paypilot.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
 
public interface PaymentRepository extends JpaRepository<Payment, Long> {
   
     List<Payment> findByUserIdOrderByScheduledDateAsc(Long userId);
 
    
    void deleteByBillId(Long billId);
}
 
 