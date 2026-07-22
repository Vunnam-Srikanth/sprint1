package com.paypilot.controller;

import com.paypilot.entity.ReminderLog;
import com.paypilot.repository.ReminderLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/**
* ReminderLogController class.
* This controller handles reminder log related API requests.
* It provides methods to:
* 1. Check log count using debug API
* 2. Get reminder logs by user ID
* 3. Get all reminder logs
*/

@RestController
@RequestMapping("/api/reminder-logs")
@CrossOrigin(origins = "http://localhost:4200")


public class ReminderLogController {

   /**
     * ReminderLogRepository object is injected here.
     * It is used to perform database operations for reminder logs.
     */

    @Autowired
    private ReminderLogRepository repository;

   /**
     * Debug API.
     * This method fetches all reminder logs and returns the count.
     * @return message showing how many logs are found
     */

    @GetMapping("/debug")
    public String debug() {
        List<ReminderLog> allLogs = repository.findAll();
        return "Found logs: " + allLogs.size();
    }

    /**
     * Get reminder logs by user ID API.
     * This method returns reminder logs for a specific user.
     * @param userId user ID
     * @return list of reminder logs for the given user
     */

    @GetMapping("/user/{userId}")
    public List<ReminderLog> getByUser(@PathVariable Long userId) {
        return repository.findByUserId(userId);
    }

    /**
     * Get all reminder logs API.
     * This method returns all reminder logs from the database.
     * @return list of all reminder logs
     */

    @GetMapping
    public List<ReminderLog> getAllLogs() {
        return repository.findAll();
    }
}
 