package com.paypilot.controller;


import com.paypilot.entity.Bill;
import com.paypilot.entity.ReminderSetting;
import com.paypilot.entity.ScheduledPayment;
import com.paypilot.repository.ReminderSettingRepository;
import com.paypilot.service.BillService;
import com.paypilot.service.ReminderSettingService;
import com.paypilot.service.ScheduledPaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;


/**
* Controller class for managing reminder settings and reminder notifications.
* This controller provides APIs to:
* 1. Add reminder settings
* 2. Get all reminder settings
* 3. Get reminder settings for a specific user
* 4. Delete a reminder setting
* 5. Get due reminders for unpaid bills
* 6. Get notification summary (overdue and upcoming bills)
* Base URL: /api/reminders
*/

@RestController
@RequestMapping("/api/reminders")
@CrossOrigin(origins = "http://localhost:4200")

public class ReminderSettingController {

    @Autowired
    private ReminderSettingService service;

    @Autowired
    private ReminderSettingRepository reminderSettingRepository;

    @Autowired
    private ScheduledPaymentService scheduledPaymentService;

    @Autowired
    private BillService billService;

    /**
     * Add a new reminder setting.
     * Example request:
     * POST /api/reminders
     * @param setting reminder setting object from request body
     * @return saved reminder setting
     */

    @PostMapping
    public ReminderSetting add(@RequestBody ReminderSetting setting) {
        return service.add(setting);
    }

    /**
     * Get all reminder settings from database.
     * Example request:
     * GET /api/reminders
     * @return list of all reminder settings
     */

    @GetMapping
    public List<ReminderSetting> getAll() {
       return service.getAll();
    }

    /**
     * Get all reminder settings for a particular user.
     * Latest settings are returned first.
     * Example request:
     * GET /api/reminders/user/1
     * @param userId ID of the user
     * @return list of reminder settings for the user
     */

    @GetMapping("/user/{userId}")
    public List<ReminderSetting> getByUser(@PathVariable Long userId) {
        return reminderSettingRepository.findByUserIdOrderByIdDesc(userId);
    }

    /**
     * Delete a reminder setting by ID.
     * Example request:
     * DELETE /api/reminders/5
     * @param id reminder setting ID
     */

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    /**
     * Get upcoming and overdue reminder messages for all unpaid bills of a user.
     * Logic:
     * - Read latest reminder setting for the user
     * - Get all bills of the user
     * - Find which bills are already paid using scheduled payments
     * - For each unpaid bill:
     *      a) If due date already passed -> overdue reminder
     *      b) If due date is within reminder days -> upcoming reminder
     * Example request:
     * GET /api/reminders/due/1
     * @param userId user ID
     * @return list of reminder messages
     */

    @GetMapping("/due/{userId}")
    public List<String> getUpcomingReminders(@PathVariable Long userId) {

        // Default reminder days is 2
        int reminderDaysBefore = 2;

        // Get latest reminder setting for the user
        List<ReminderSetting> settings = reminderSettingRepository.findByUserIdOrderByIdDesc(userId);
        if (!settings.isEmpty()) {
            reminderDaysBefore = settings.get(0).getReminderDaysBefore();
        }

        LocalDate today = LocalDate.now();
        List<String> reminders = new ArrayList<>();

        // Step 1: Get all bills for this user
        List<Bill> bills = billService.getAllBillsByUserId(userId);

        // Step 2: Find all paid bill IDs from scheduled payments
        List<ScheduledPayment> payments = scheduledPaymentService.getPaymentsByUserId(userId);
        Set<Long> paidBillIds = new HashSet<>();

        for (ScheduledPayment payment : payments) {
            if (Boolean.TRUE.equals(payment.getIsPaid())) {
                paidBillIds.add(payment.getBillId());
            }
        }

        // Step 3: Check each bill and create reminders only for unpaid bills
        for (Bill bill : bills) {

           // Skip null bill or null due date
            if (bill == null || bill.getDueDate() == null) {
                continue;
            }

           // Skip bill if already paid
            if (paidBillIds.contains(bill.getId())) {
                continue;
            }

           LocalDate dueDate = bill.getDueDate();
            long daysLeft = ChronoUnit.DAYS.between(today, dueDate);

            // If due date already passed
            if (daysLeft < 0) {
                String message = String.format(
                        "⚠️ Your %s (Amount: ₹%.2f) was due on %s and is still unpaid!",
                        safe(bill.getTitle()),
                        bill.getAmount(),
                        dueDate

                );
                reminders.add(message);
            }

           // If due date is within reminder period

           else if (daysLeft <= reminderDaysBefore) {
                String message = String.format(
                        "You have %d day%s left to pay your %s (Amount: ₹%.2f, Due: %s)",
                        daysLeft,
                        (daysLeft == 1 ? "" : "s"),
                        safe(bill.getTitle()),
                        bill.getAmount(),
                       dueDate

                );
                reminders.add(message);
            }
        }

        return reminders;
    }

   /**
     * Get notification summary for unpaid bills.
     * Returns:
     * - Overdue = number of bills whose due date has passed
     * - Upcoming = number of bills due within reminder setting days
     * Example request:
     * GET /api/reminders/notifications/1
     * @param userId user ID
     * @return map containing overdue and upcoming bill counts
     */

    @GetMapping("/notifications/{userId}")
    public Map<String, Integer> getNotificationSummary(@PathVariable Long userId) {

        // Default reminder days is 2
        int reminderDaysBefore = 2;

       // Get latest reminder setting for the user
        List<ReminderSetting> settings = reminderSettingRepository.findByUserIdOrderByIdDesc(userId);
        if (!settings.isEmpty()) {
            reminderDaysBefore = settings.get(0).getReminderDaysBefore();
        }

        LocalDate today = LocalDate.now();

       // Get all bills
        List<Bill> bills = billService.getAllBillsByUserId(userId);

        // Get paid bill IDs
        List<ScheduledPayment> payments = scheduledPaymentService.getPaymentsByUserId(userId);
        Set<Long> paidBillIds = new HashSet<>();
        for (ScheduledPayment payment : payments) {
            if (Boolean.TRUE.equals(payment.getIsPaid())) {
                paidBillIds.add(payment.getBillId());
            }
        }
        int overdue = 0;
        int upcoming = 0;

        // Count overdue and upcoming unpaid bills
        for (Bill bill : bills) {
            if (bill == null || bill.getDueDate() == null) {
                continue;
            }

           if (paidBillIds.contains(bill.getId())) {
                continue;
            }

           long daysLeft = ChronoUnit.DAYS.between(today, bill.getDueDate());

           if (daysLeft < 0) {
                overdue++;
            } else if (daysLeft <= reminderDaysBefore) {
                upcoming++;
            }
        }
        Map<String, Integer> notification = new HashMap<>();
        notification.put("Overdue", overdue);
        notification.put("Upcoming", upcoming);
        return notification;
   }

   /**
     * Helper method to safely return bill title.
     * If title is null, return "bill" instead of causing issues.
     * @param title bill title
     * @return original title if not null, otherwise "bill"
     */

    private String safe(String title) {
        if (title == null) {
            return "bill";
        }
        return title;
    }
}

 