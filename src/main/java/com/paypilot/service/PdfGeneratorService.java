package com.paypilot.service;


import com.itextpdf.text.*;

import com.itextpdf.text.pdf.PdfPCell;

import com.itextpdf.text.pdf.PdfPTable;

import com.itextpdf.text.pdf.PdfWriter;

import com.paypilot.entity.Bill;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.stereotype.Service;


import java.io.ByteArrayOutputStream;

import java.io.IOException;

import java.util.Date;


/**

* Service class used to generate a PDF receipt for a bill.

*

* This class creates a PDF document that contains:

* 1. Bill receipt title

* 2. Bill metadata such as bill ID, owner's name, generated date

* 3. Bill details such as title, category, amount, and due date

* 4. Footer message

*

* The generated PDF is returned as a ByteArrayOutputStream,

* which can be sent to the client for download.

*/

@Service

public class PdfGeneratorService {


    @Autowired

    private UserService userService;


    /**

     * Font used for the main title in the PDF.

     */

    private final Font titleFont = new Font(Font.FontFamily.HELVETICA, 20, Font.BOLD);


    /**

     * Font used for table headers in the PDF.

     */

    private final Font headerFont = new Font(Font.FontFamily.HELVETICA, 12, Font.BOLD);


    /**

     * Font used for normal content in the PDF.

     */

    private final Font normalFont = new Font(Font.FontFamily.HELVETICA, 12, Font.NORMAL);


    /**

     * Helper method to create a table cell with text, font, and alignment.

     *

     * @param text text to display inside the cell

     * @param font font style to apply

     * @param alignment horizontal alignment of the text

     * @return formatted PdfPCell object

     */

    private PdfPCell getCell(String text, Font font, int alignment) {

        PdfPCell cell = new PdfPCell(new Phrase(text, font));

        cell.setPadding(8);                  // space inside cell

        cell.setHorizontalAlignment(alignment); // text alignment

        cell.setBorderWidth(1);              // border thickness

        return cell;

    }


    /**

     * Generates a PDF receipt for the given bill.

     *

     * Steps followed:

     * 1. Read bill details

     * 2. Get bill owner's name using userId

     * 3. Create PDF document

     * 4. Add title

     * 5. Add bill metadata table

     * 6. Add bill details table

     * 7. Add footer note

     * 8. Close the document and return it

     *

     * @param bill bill object for which PDF receipt is generated

     * @return ByteArrayOutputStream containing the PDF content

     * @throws DocumentException if any PDF creation error occurs

     * @throws IOException if any input/output error occurs

     */

    public ByteArrayOutputStream generatePdf(Bill bill) throws DocumentException, IOException {


        // -------------------------------

        // Step 1: Collect bill information

        // -------------------------------

        String billId = String.valueOf(bill.getId());

        String billOwnerName = userService.getUserById(bill.getUserId()).getName();

        String billGenerationDate = new Date().toString();

        String billTitle = bill.getTitle();

        String billCategory = bill.getCategory().toString();

        String billAmount = String.valueOf(bill.getAmount());

        String billDueDate = bill.getDueDate().toString();


        // Output stream will store the PDF data in memory

        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();


        // Create a PDF document with A4 page size and margins

        Document document = new Document(PageSize.A4, 50, 50, 50, 50);


        // Connect PDF writer to document and output stream

        PdfWriter.getInstance(document, outputStream);


        // Open the document to start writing content

        document.open();


        // -------------------------------

        // Step 2: Add PDF title

        // -------------------------------

        Paragraph title = new Paragraph("BILL RECEIPT", titleFont);

        title.setAlignment(Element.ALIGN_CENTER);

        title.setSpacingAfter(20); // add space after title

        document.add(title);


        // -------------------------------

        // Step 3: Add metadata table

        // -------------------------------

        PdfPTable metaTable = new PdfPTable(2); // 2 columns

        metaTable.setWidthPercentage(100);

        metaTable.setSpacingAfter(20);


        metaTable.addCell(getCell("Bill ID:", headerFont, Element.ALIGN_LEFT));

        metaTable.addCell(getCell(billId, normalFont, Element.ALIGN_LEFT));


        metaTable.addCell(getCell("Bearer's Name:", headerFont, Element.ALIGN_LEFT));

        metaTable.addCell(getCell(billOwnerName, normalFont, Element.ALIGN_LEFT));


        metaTable.addCell(getCell("Generated Date:", headerFont, Element.ALIGN_LEFT));

        metaTable.addCell(getCell(billGenerationDate, normalFont, Element.ALIGN_LEFT));


        document.add(metaTable);


        // -------------------------------

        // Step 4: Add bill details table

        // -------------------------------

        PdfPTable detailsTable = new PdfPTable(2); // 2 columns

        detailsTable.setWidthPercentage(100);

        detailsTable.setSpacingBefore(10);


        detailsTable.addCell(getCell("Title", headerFont, Element.ALIGN_LEFT));

        detailsTable.addCell(getCell(billTitle, normalFont, Element.ALIGN_LEFT));


        detailsTable.addCell(getCell("Category", headerFont, Element.ALIGN_LEFT));

        detailsTable.addCell(getCell(billCategory, normalFont, Element.ALIGN_LEFT));


        detailsTable.addCell(getCell("Amount", headerFont, Element.ALIGN_LEFT));

        detailsTable.addCell(getCell("₹" + billAmount, normalFont, Element.ALIGN_LEFT));


        detailsTable.addCell(getCell("Due Date", headerFont, Element.ALIGN_LEFT));

        detailsTable.addCell(getCell(billDueDate, normalFont, Element.ALIGN_LEFT));


        document.add(detailsTable);


        // -------------------------------

        // Step 5: Add footer

        // -------------------------------

        Paragraph footer = new Paragraph(

                "This is a system-generated bill. No signature required.",

                new Font(Font.FontFamily.HELVETICA, 10, Font.ITALIC)

        );

        footer.setSpacingBefore(30);

        footer.setAlignment(Element.ALIGN_CENTER);

        document.add(footer);


        // -------------------------------

        // Step 6: Close document

        // -------------------------------

        document.close();


        // Return the PDF data

        return outputStream;

    }

}
 