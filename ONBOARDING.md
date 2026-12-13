# Customer API integration

The form loads an existing customer on page load and updates that same record.
It does not decode or decrypt JWTs, generate Excel files, request directory access,
or store customer data or PDFs in browser storage or the local frontend folder.

The API contract is documented in `backend/README.md`:

- `GET /api/customers/:CustomerID` returns customer data and existing document metadata.
- `GET /api/customers/:CustomerID/documents/:field` downloads a protected PDF.
- `POST /api/customers/update` accepts multipart form fields and optional PDFs.

The browser calls the same-origin server relay in `server/customerProxy.js`.
The relay adds the backend Bearer token and allows only lookup, document download, and update of the
configured temporary customer. Import and export endpoints are unavailable
through this relay. The backend handles database updates and document storage.

## Run locally

1. Start the backend on port 3000 using its own configuration.
2. Copy `.env.example` to `.env.local` if needed and configure:

   ```dotenv
   CUSTOMER_API_URL=http://localhost:3000
   CUSTOMER_API_TOKEN=<backend API_TOKEN>
   PORT=3001
   ```

3. Set the temporary customer ID in `src/constants/settings.js`:

   ```js
   const settings = {
     domain: process.env.REACT_APP_URL,
     customerId: '3380',
     // Other settings…
   };
   ```

4. Run `npm start` and open `http://localhost:3001/`.

The page and server relay both read `settings.customerId`. Change this constant
to use another customer, then restart the frontend server. The server rejects
other customer IDs. No customer ID environment variables or JWT processing are used.

`CUSTOMER_API_TOKEN` stays in Node; never rename it to `REACT_APP_*` or put it
in frontend source. Existing local frontend configuration has been migrated
from the former public token and submission URL settings.

For a built app, run `npm run build` followed by `npm run serve`. This serves
the React build and the same relay on localhost:3001. A static-only host cannot
run the relay. Before exposing this temporary static-customer portal publicly,
place it behind authenticated access and replace the static ID with server-side
customer authorization, as required by the backend instructions.

## Form behavior

Customer details are prefilled from the API, with loading and retry states.
The form stays disabled when lookup fails. Customers can edit all displayed business, contact, and location fields,
including country, city, state code, email, and phone numbers. The customer ID
remains fixed. The backend updates that customer and sets `is_updated = 1`
in the same database transaction.
Unknown cities use the Other field, and the actual city name is submitted.

Submissions contain exactly the 18 allowed text fields, using canonical API
names (`CustomerID`, `CustomerName`, `TRNNumber`, etc.). Text lengths and
required fields match the backend contract. Each optional PDF uses the
`tradeLicense` or `vatCertificate` form field and is limited to 5 MiB. The browser
sets the multipart Content-Type and boundary. Omitted PDFs retain the existing
server documents. Existing files appear in each upload box with their filename,
an Uploaded status, Download, and Clear. A replacement can be selected through
the same box. Clear schedules deletion when Submit succeeds; Undo cancels it.
The native file picker remains empty because browsers cannot prefill it.

Documents use the customer ID followed by the lower-case email as their filename, such as
`3380-customer@example.com.pdf`. The database stores only this filename; storage
continues to use separate trade_licence and vat_certificate folders. On a
successful update, legacy ID-based files and files using an old email are renamed.
A valid email is required when keeping or uploading documents. Clear submits
`removeTradeLicense=true` or `removeVatCertificate=true`; the corresponding
filename becomes NULL, and the physical file is deleted after database commit.
The backend checks stored files before reporting them as available on reload.

Success requires an explicit committed response for the matching customer.
The form retains customer details and clears selected file inputs after success.
Backend validation errors appear on the corresponding fields and uploads.
Committed cleanup warnings are displayed without retrying the update. Failed
requests retain entered data; interrupted updates instruct the user to verify
the record before submitting again.

## Validation

- `npm test -- --watchAll=false --runInBand` checks frontend lookup, multipart
  mapping, validation responses, failure handling, and form behavior.
- `node --test server/customerProxy.test.js` checks the relay's customer scope,
  authentication forwarding, and multipart handling using a test backend.
- `npm run check:api` performs a read-only lookup through the relay against the
  configured real backend and prints status and customer ID only.
- `npm run build` checks the production bundle.
