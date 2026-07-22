package com.paypilot.entity;


import jakarta.persistence.AttributeConverter;

import jakarta.persistence.Converter;

/**
* Converts Boolean values to Y/N in the database.
* true  -> Y
* false -> N
*/

@Converter(autoApply = true)
public class BooleanToYNConverter implements AttributeConverter<Boolean, String> {
    /**
     * Converts Boolean value to database value.
     */
    @Override
    public String convertToDatabaseColumn(Boolean value) {
        return (value != null && value) ? "Y" : "N";
    }
    /**
     * Converts database value back to Boolean.
     */
    @Override
    public Boolean convertToEntityAttribute(String dbData) {
        return "Y".equalsIgnoreCase(dbData);
    }
}
 