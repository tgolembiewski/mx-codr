---
name: files-and-images
description: "Photos, images and documents that users upload, show, download or delete in a Mendix app: the System.Image and System.FileDocument entities, the Marketplace File Uploader, thumbnails and large photos, document lists with name and size, download and delete, and a PDF the app generates (invoice, receipt, report). Use before building any upload, photo, picture, attachment, document or file feature, and when an image or a file upload does not build or does not show."
---

# Files and images

A Mendix 11 app (React client) uploads, shows and downloads files with a few
fixed parts, each below built, checked and used in the browser. Take these; do not
search the mxcli binary or the widget packages for other spellings.

## 1. The entities

A photo is a specialisation of `System.Image`, a document of `System.FileDocument`,
each owned by the object it belongs to:

```sql
create or modify persistent entity Catalogue.ProductPhoto extends System.Image (
);
create or modify persistent entity Catalogue.ProductDocument extends System.FileDocument (
);
create or modify association Catalogue.Product_Photos
  from Catalogue.ProductPhoto to Catalogue.Product
  type Reference owner Default on delete cascade;
create or modify association Catalogue.Product_Documents
  from Catalogue.ProductDocument to Catalogue.Product
  type Reference owner Default on delete cascade;
```

`Name`, `Size` and `Contents` come from `System.FileDocument`; give the role
`read`/`write` on them like on any attribute (no `write *` on the specialisation:
CE6592).

## 2. Uploading: the Marketplace File Uploader

**A new app does not have the File Uploader. Install it yourself, now** -- headless, about a
minute, before the first upload page (`imageuploader`, `fileuploader` and `filemanager` are
refused until it is there):

```bash
./mxcli run stop -p App.mpr && ./mxcli marketplace install 235351 -p App.mpr && ./mxcli fix widgets -p App.mpr
./mxcli run --local --watch --detach -p App.mpr      # boot again before the next test run
```

235351 is the File Uploader (publisher Mendix). The install repairs what a headless install leaves
(CE0463) itself. It needs mxcli logged in (`./mxcli auth status`). When it is not, the install
stops with the login message -- ask the person to run `./mxcli auth login` and wait; when nobody
can answer (an unattended run), report the upload as not built, with that reason.

"Not installed" is never a reason to leave out or defer an upload the request names: install it.
Only when the install itself fails: the built-in `filemanager` in a data view over the image or
file (`filemanager Customer_LogoManager (Type: Upload, ...)`), with the install's error quoted in
the final report.

The test of that feature uploads a file through the uploader (Playwright's `setInputFiles` on its
file input, a 1x1 PNG is enough) and asserts the row it made, by its name, in the list or the data.

After an exec that writes a `fileuploader`, run `./mxcli fix widgets -p App.mpr`; without it the
build fails with CE0463.

The widget sits in a data view over the owner. It creates each file through a
nanoflow, then commits it on success and deletes it on failure:

```sql
dataview ProductDetail_DocumentsForm (DataSource: $Product) {
  fileuploader ProductDetail_DocumentsUploader (
    uploadMode: 'files',                         -- 'images' + associatedImages + createImageAction for photos
    associatedFiles: $currentObject/Catalogue.Product_Documents,
    createFileAction: nanoflow Catalogue.NF_ProductDocument_Create,
    onUploadSuccessFile: nanoflow Catalogue.NF_ProductDocument_Uploaded,
    onUploadFailureFile: nanoflow Catalogue.NF_ProductDocument_Failed,
    maxFileSize: 25
  ) {
    allowedfileformat pdf (configMode: 'simple', predefinedType: 'pdfFile')
    allowedfileformat word (configMode: 'simple', predefinedType: 'msWordFile')
  }
}
```

```sql
create or modify nanoflow Catalogue.NF_ProductDocument_Create ($Product: Catalogue.Product)
begin
  @caption 'Start the document'
  $Document = create Catalogue.ProductDocument (Product_Documents = $Product) refresh;
  @caption 'Store the document'
  commit $Document refresh;
end;
```

The create nanoflow must create the object: one that returns without creating it
leaves the widget stuck ("did not create any objects within 10 seconds").

## 3. Showing a photo

**Thumbnail and large photo.** Since mxcli 0.27 the Image widget binds to the photo object
in context: put it in a data view, list view or gallery over the `System.Image` specialisation
(or over a `$currentObject` path to it) and size it with `WidthUnit: pixels, Width: 64` for a
list, `320` for a page. Outside a data container, or over an entity that does not extend
`System.Image`, `check` refuses it. The legacy `dynamicimage` is refused in a React-client app (CE0582).

```sql
-- inside the page's data view over the product
listview ProductDetail_PhotosList (DataSource: $currentObject/Catalogue.Product_Photos) {
  image ProductDetail_PhotoImage (Image: $currentObject, WidthUnit: pixels, Width: 64)
}
```

**`ImageType` takes `image`, `imageUrl` or `icon` only.** Another value, such as
`dynamicImage`, is stored without a warning and shows nothing.

## 4. A list of documents: name, size, download, delete

Name, size in KB, Download (`download file`) and Delete (which re-opens the page): the grid and both
microflows are in `reference/documents.md`; copy them from there. MDL divides with `div`, not `/`.

## 5. Traps

- **Strict mode turns the File Uploader's own Remove off.** It calls
  `mx.data.remove`, which Production security disables. Delete from the grid's row
  button instead (section 4).
- **A microflow that deletes leaves the row on screen.** MDL has no
  refresh-in-client for `delete`; re-open the page (section 4).
- **Uploading on a create form commits the owner.** Committing the new photo
  commits the new product with it, empty name included. Put the uploader on the
  owner's page after it is saved, or accept that the upload saves it.
- **In a browser test, wait for a grid cell's text, not for its row.** The row
  exists before its cells are filled.

## 6. A document the app generates (PDF)

An invoice, receipt or report is a laid-out page (columns at their own x, a bold header row, amounts
right-aligned), never lines padded with spaces in Courier. Before you write one, read `reference/documents.md`:
the verified Java action that writes the PDF, and the other ways.
