package com.paypilot.service;


import com.paypilot.entity.ReminderSetting;

import com.paypilot.repository.ReminderSettingRepository;

import org.springframework.stereotype.Service;


import java.util.List;


/**

* Service class for handling reminder setting operations.

*

* This class is responsible for:

* 1. Adding a new reminder setting

* 2. Fetching all reminder settings

* 3. Fetching reminder settings for a specific user

* 4. Deleting a reminder setting by ID

*

* It interacts with the ReminderSettingRepository

* to perform database operations.

*/

@Service

public class ReminderSettingService {


    /**

     * Repository object used to access reminder setting data

     * from the database.

     */

    private final ReminderSettingRepository repo;


    /**

     * Constructor-based dependency injection for ReminderSettingRepository.

     *

     * @param repo repository used for reminder setting database operations

     */

    public ReminderSettingService(ReminderSettingRepository repo) {

        this.repo = repo;

    }


    /**

     * Adds and saves a new reminder setting.

     *

     * @param r reminder setting object to be saved

     * @return saved reminder setting object

     */

    public ReminderSetting add(ReminderSetting r) {

        return repo.save(r);

    }


    /**

     * Retrieves all reminder settings from the database.

     *

     * @return list of all reminder settings

     */

    public List<ReminderSetting> getAll() {

        return repo.findAll();

    }


    /**

     * Retrieves reminder settings for a specific user.

     * The latest settings are returned first.

     *

     * @param userId ID of the user

     * @return list of reminder settings for the given user

     */

    public List<ReminderSetting> getByUserId(Long userId) {

        return repo.findByUserIdOrderByIdDesc(userId);

    }


    /**

     * Deletes a reminder setting using its ID.

     *

     * @param id ID of the reminder setting to delete

     */

    public void delete(Long id) {

        repo.deleteById(id);

    }

}
 