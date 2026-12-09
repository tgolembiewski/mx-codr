# A list of documents, and a document the app generates

The files-and-images skill points here from its sections 4 and 6.

## 4. A list of documents: name, size, download, delete

```sql
datagrid ProductDetail_DocumentsGrid (DataSource: $currentObject/Catalogue.Product_Documents) {
  column (Attribute: Name, Caption: 'Name') { textfilter ProductDetail_DocumentNameFilter }
  column (Caption: 'Size', ShowContentAs: dynamicText, DynamicText: '{1}',
          DynamicTextParams: ({1} = toString(ceil($currentObject/Size div 1024)) + ' KB'))
  column (Caption: 'Actions', ShowContentAs: customContent) {
    actionbutton ProductDetail_DocumentDownloadButton (Caption: 'Download',
      Action: call microflow Catalogue.ACT_ProductDocument_Download(Document = $currentObject),
      Icon: 'Atlas_Core.Atlas_Filled.cloud-download')
    actionbutton ProductDetail_DocumentDeleteButton (Caption: 'Delete',
      Action: call microflow Catalogue.ACT_ProductDocument_Delete(Document = $currentObject, Product = $Product),
      Icon: 'Atlas_Core.Atlas_Filled.trash-can')
  }
}
```

MDL divides with `div`, not `/`.

```sql
create or modify microflow Catalogue.ACT_ProductDocument_Download ($Document: Catalogue.ProductDocument)
begin
  @caption 'Offer the document for download'
  download file $Document;
end;

create or modify microflow Catalogue.ACT_ProductDocument_Delete ($Document: Catalogue.ProductDocument, $Product: Catalogue.Product)
begin
  @caption 'Remove the document'
  delete $Document;
  @caption 'Show the product again, with its documents up to date'
  show page Catalogue.Product_Detail (Product = $Product);
end;
```

## 6. A document the app generates (PDF)

A document a person reads -- an invoice, a receipt, a report -- is a laid-out
page: each column placed at its own x position, a bold header row with a rule
under it, amounts and totals right-aligned. Lines padded with spaces in a
monospace font (Courier) are not that, nor is one text block with line breaks.

The cheapest verified way here: a Java action that writes the PDF itself, one
`BT ... Tj ET` per cell, with the standard Type1 fonts `Helvetica` and
`Helvetica-Bold` (nothing to embed, no library), and stores the bytes in a
`System.FileDocument` specialisation. Compiled and opened in a viewer:

```java
// BEGIN EXTRA CODE: the content stream and two helpers
private final StringBuilder cs = new StringBuilder();
// F1 = Helvetica, F2 = Helvetica-Bold, named in the page's /Resources /Font
void text(boolean bold, double size, double x, double y, String t) {
  t = t.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
  cs.append("BT /").append(bold ? "F2" : "F1").append(' ').append(size).append(" Tf ")
    .append(x).append(' ').append(y).append(" Td (").append(t).append(") Tj ET\n");
}
void right(boolean bold, double size, double xr, double y, String t) {  // right edge at xr
  double w = 0;                                    // Helvetica: digits 0.556 em, '.' ' ' 0.278
  for (char c : t.toCharArray()) w += Character.isDigit(c) ? 0.556 : c == '.' || c == ' ' ? 0.278 : 0.6;
  text(bold, size, xr - w * size, y, t);
}
// BEGIN USER CODE: header, rule, rows, total
text(true, 10, 40, 700, "Item"); right(true, 10, 300, 700, "Qty"); right(true, 10, 400, 700, "Price");
cs.append("0.6 w 40 696 m 400 696 l S\n");
text(false, 10, 40, 684, "Coffee"); right(false, 10, 300, 684, "2"); right(false, 10, 400, 684, "6.40");
text(true, 10, 40, 664, "Total"); right(true, 10, 400, 664, "6.40");
// font objects: << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> and /Helvetica-Bold;
// then catalog, pages, page (/MediaBox [0 0 595 842]), the stream, xref; bytes in ISO-8859-1;
Core.storeFileDocumentContent(getContext(), document, "receipt.pdf", new java.io.ByteArrayInputStream(bytes));
```

Start a new page when `y` falls below the bottom margin. A document template
that already exists in the app is the other way; mxcli does not write one, and
Mendix's Document Generation module (it needs its cloud service) only if the
app already has it -- neither is verified here.

## 5. Traps

- **Strict mode turns the File Uploader's own Remove off.** It calls
  `mx.data.remove`, which Production security disables. Delete from the grid's row
  button instead, as above.
- **A microflow that deletes leaves the row on screen.** MDL has no
  refresh-in-client for `delete`; re-open the page, as `ACT_ProductDocument_Delete`
  does.
- **Uploading on a create form commits the owner.** Committing the new photo
  commits the new product with it, empty name included. Put the uploader on the
  owner's page after it is saved, or accept that the upload saves it.
- **In a browser test, wait for a grid cell's text, not for its row.** The row
  exists before its cells are filled.

