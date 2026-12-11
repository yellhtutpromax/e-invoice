# E-invoicing customer form

Run `npm.cmd start` on Windows (or `npm start`). The form is at `/`.
SheetJS reads and writes XLSX files; jose verifies JWT signatures and claims.
No test files were added. Submit makes no HTTP request and needs no submission URL.

## Invitation links

Use `/?jwt=<signed-JWT>`. `?token=` and `?=<signed-JWT>` are also accepted.
An absent token opens a new registration. An empty, malformed, expired, or
unreadable token opens the “Can't decrypt invitation” modal and disables the
form. The customer may explicitly start a new registration instead.

The JWT payload may contain the customer directly, or under `customer` or
`data`. The exact Excel column names below are accepted, as are camelCase
and snake_case aliases in `src/utils/invitation.js`. Send identifiers as
strings to preserve leading zeros. `exp` and `nbf`, if supplied, are numeric
JWT timestamps in seconds. Include a valid `Email` for invitation matching.

Set `REACT_APP_JWT_SECRET` in `.env.local` to the exact UTF-8 secret used by
the sender to sign HS256 invitations, then restart the dev server or rebuild.
The `jose` library verifies the signature and validates `exp` and `nbf` before
any customer data is prefilled. The accepted algorithm is pinned to HS256,
matching the sample tokens in the reference workbook. Missing configuration,
wrong signatures, unsupported algorithms, and invalid claims show the modal.
Without a token, a new registration still opens without requiring the secret.

These tokens are signed JWTs: their payloads are decoded after verification,
not decrypted. Encrypted five-part JWE tokens require their encryption format
and key setup and currently produce the unreadable-invitation modal.

`REACT_APP_*` values are embedded in the browser bundle and visible to visitors.
This requested shared-secret setup is for the local workflow; it does not
provide a production server-side authentication boundary.

The invited email is read-only. Its original value is used for matching the
local workbook row. Without an invitation, the entered email is used.
After a verified successful save, all form values, file inputs, errors, and
invitation identity are cleared. A success modal and banner confirm the save;
the empty form is ready for another registration. Failed saves retain the form.

## Save to a local folder (no backend)

1. Open the page in desktop Chrome or Edge on HTTPS or localhost.
2. Complete the form, select the PDFs, and click **Submit registration**.
3. Allow browser access to your local `public` folder when prompted. On the
   first connection, the browser requires selecting that folder once.
4. Close the Excel workbook in desktop Excel before saving changes to it.

The folder handle is remembered in IndexedDB and restored on future visits.
Submit reuses it directly; Chrome/Edge may ask to renew its permission.
When the existing read/write grant is valid, Submit does not call the permission
request or folder picker. In Chrome's renewal prompt, choose **Allow on every
visit** when available to keep permission across visits. The browser controls
this setting; the application cannot select it on the user's behalf. Clearing
site data, private browsing, or blocked browser storage can require connecting
the folder again. No files are written just by granting folder access.
Unsupported browsers display an explanation instead of attempting a download
or sending a request. Permission granted in chat cannot replace the browser's
own directory-access grant.

The application creates missing directories and saves these files relative
to the selected public folder:

```text
public/
  reports/
    Customers_E_Invoice.xlsx
    files/
      trade_licence/<CustomerID-or-email>.pdf
      vat_certificate/<CustomerID-or-email>.pdf
```

PDFs are copied from the selected files; their originals are not deleted.
The existing Customer ID is retained when the submitted ID is empty. Without
an ID, the lower-case email is used as the PDF basename. Unsafe filename
characters are percent-encoded instead of removed, to avoid path traversal
and collisions. Existing PDFs with the same name and document type are
replaced when a new PDF is selected. Unselected documents are retained.

The workbook is created if missing. For an existing workbook, the customer
row is updated by email (case-insensitive, ignoring surrounding whitespace),
or a row is appended when the email is new. Other rows and sheets are retained.
Duplicate matching emails, conflicting Customer IDs, unreadable workbooks,
and unexpected headers stop the save instead of discarding existing data.
An existing sheet with the requested columns is reused; new workbooks use
the sheet name `Customers`. This feature supports a tabular customer workbook;
round-trip fidelity for advanced Excel objects such as charts is not guaranteed.

The master sheet keeps exactly the requested 15 columns for new workbooks.
Phase, ASP name, note, and relative PDF paths are saved in a second sheet
named `Customer Details`, matched by email. Identifiers and input values are
written as literal text to preserve leading zeros and avoid formula execution.

Workbook bytes are validated in memory before saving. Each file is written,
closed, and read back before proceeding to the next; the workbook is saved
last. It is not created as an empty placeholder while PDFs are still being
written. If a write fails, the service attempts to restore the previous files.
If restoration fails, it tells the user to inspect the reports folder before
retrying. Browser Web Locks serialize this app's saves across tabs; detected
external edits abort the save. This is not a cross-application transaction.

Development must be started with `npm start` or `npm run dev`. These commands
use `scripts/start.js`, which disables public-folder watching while retaining
React source hot updates. Do not launch `react-scripts start` directly: it
bypasses this configuration and can reload the page during a report save.
Static-file full-page reloads are disabled as well; saving does not register a
browser beforeunload confirmation. Restart an
already-running server once after this change. Otherwise a generated file can
reload the page and interrupt the remaining writes. Success is shown only
after read-back verification. An empty workbook left by an interrupted initial
save is treated as a new workbook; nonempty unreadable workbooks are retained
and reported as errors.

`src/services/customerSubmission.js` handles folder access and disk writes;
`src/utils/customerWorkbook.js` handles Excel creation and row updates.
`REACT_APP_CUSTOMER_SUBMIT_URL` is no longer used and can be removed from
your environment. No files are uploaded, and different computers do not
automatically share the same workbook.

## Master columns (ordered)

Customer ID, Customer Name, Address, City, State Code, Country Code,
Contact Person Name, Phone1, Phone2, Email, TRN Number, TIN Number,
Trade License Number, License Authority, PEPPOL ID.

Mapping lives in `src/constants/onboarding.js`. Country codes use ISO alpha-2.
The UAE codes supplied for this project are in `stateCodeByCityName`; Al Ain
uses AUH. Non-UAE state codes can be entered manually. Other cities use OTH.

## Local dropdown data and validation

`src/constants/locations.js` exports `countryDb`, `cityByCountryCode`, and
`stateCodeByCityName`. The country list contains 249 countries/territories.
City lists are curated, including all seven UAE emirates, Al Ain, Gulf cities,
and common cities elsewhere; they are not an exhaustive world city database.
Every country ends with Other and an input for the actual city name. Extend
the local constants as needed. Country flags use Unicode; UAE also uses the
existing local flag image. No location APIs, CDN assets, or downloads run in
the customer's browser.

PEPPOL ID uses `/^\d{4}-\d{10}$/`. Each upload accepts one PDF up to 5 MiB
(5 × 1024 × 1024 bytes), checking extension, MIME type when available, and
the `%PDF-` header. The user did not mark uploads as required, so they are
optional. Company, licence, authority, TRN, TIN, PEPPOL, address, country,
city, and the email used for matching are required.
