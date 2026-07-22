package com.paypilot.entity;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class UserTest {

    @Test
    void noArgConstructor_shouldCreateEmptyUser() {
        User user = new User();

        assertNotNull(user);
        assertNull(user.getId());
        assertNull(user.getName());
        assertNull(user.getEmail());
        assertNull(user.getPassword());
    }

    @Test
    void settersAndGetters_shouldWorkCorrectly() {
        User user = new User();
        user.setId(1L);
        user.setName("John Doe");
        user.setEmail("john@example.com");
        user.setPassword("password123");

        assertEquals(1L, user.getId());
        assertEquals("John Doe", user.getName());
        assertEquals("john@example.com", user.getEmail());
        assertEquals("password123", user.getPassword());
    }

    @Test
    void setters_shouldAllowOverwritingValues() {
        User user = new User();
        user.setEmail("first@example.com");
        user.setEmail("second@example.com");

        assertEquals("second@example.com", user.getEmail());
    }

    @Test
    void id_shouldBeSettableToNull() {
        User user = new User();
        user.setId(100L);
        user.setId(null);

        assertNull(user.getId());
    }

    @Test
    void name_shouldHandleEmptyString() {
        User user = new User();
        user.setName("");

        assertEquals("", user.getName());
    }

    @Test
    void email_shouldHandleEmptyString() {
        User user = new User();
        user.setEmail("");

        assertEquals("", user.getEmail());
    }

    @Test
    void password_shouldHandleEmptyString() {
        User user = new User();
        user.setPassword("");

        assertEquals("", user.getPassword());
    }

    @Test
    void allFields_shouldHandleNullValues() {
        User user = new User();
        user.setId(null);
        user.setName(null);
        user.setEmail(null);
        user.setPassword(null);

        assertNull(user.getId());
        assertNull(user.getName());
        assertNull(user.getEmail());
        assertNull(user.getPassword());
    }

    @Test
    void id_shouldHandleZeroValue() {
        User user = new User();
        user.setId(0L);

        assertEquals(0L, user.getId());
    }

    @Test
    void id_shouldHandleNegativeValue() {
        User user = new User();
        user.setId(-1L);

        assertEquals(-1L, user.getId());
    }

    @Test
    void name_shouldHandleSpecialCharacters() {
        User user = new User();
        user.setName("John O'Brien-Smith-Jones");

        assertEquals("John O'Brien-Smith-Jones", user.getName());
    }

    @Test
    void email_shouldHandleSpecialCharacters() {
        User user = new User();
        user.setEmail("user+tag@subdomain.example.com");

        assertEquals("user+tag@subdomain.example.com", user.getEmail());
    }

    @Test
    void password_shouldHandleSpecialCharacters() {
        User user = new User();
        user.setPassword("P@ssw0rd!#$%");

        assertEquals("P@ssw0rd!#$%", user.getPassword());
    }
}
