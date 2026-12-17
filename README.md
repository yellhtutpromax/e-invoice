# Customer portal

The form reads the complete invitation in ?t= and sends updates directly to the
separate backend. The backend commits the save, then sends admin email through
Mailjet using its private credentials and HTML template. React displays the
backend's save result and any email warning; it makes no separate email request.

Production frontend: https://monacustomer.application.ae:121
Production backend: https://monacustomer.application.ae:125

For development, set public/api-config.js to your backend and run npm start.
For IIS production, use deploy/iis/api-config.js as the production configuration:

    npm run build
    Copy-Item deploy/iis/api-config.js build/api-config.js

Deploy the contents of build to the IIS site's physical path. The build includes
public/web.config for React routing. Configure the IIS HTTPS hostname
monacustomer.application.ae on port 121 with its valid certificate. IIS URL Rewrite
is required; ARR and an additional frontend Node email service are not required.
Do not retain the old notify-admin or port 3000 rewrite rules on the server.

Keep REACT_JWT_SECRET in the frontend .env.local for invitation reading at build
time, matching the backend invitation key. Email credentials do not belong in
React. Changing the invitation key requires rebuilding. Invitation decryption
works on HTTP/HTTPS localhost, IP, and DNS origins without Web Crypto.
Run npm run test:invitations for regression checks.

All mail settings live in backend/.env. See backend/.env.example and the backend
README for deployment. The template is backend/src/templates/admin-email.html.
A failed email does not roll back the committed save or trigger an automatic retry.
The response reports adminNotification.status as accepted, failed, or disabled.
Mailjet acceptance is not a guarantee of inbox delivery.
After a confirmed submission, the form and progress sidebar are replaced by a
success message. Email warnings remain visible alongside the saved confirmation.
Failed submissions keep the form available for correction or retry.

Email address is required. For country AE, TRN must be 15 digits and TIN must be
10 digits. Other countries can enter their local TRN/TIN formats (up to 50
characters). Both tax fields remain required. Input controls and the backend
validator use the same country-specific rules.
PEPPOL ID is optional free text (up to 50 characters); no prefix is added.
Licence issuing authority uses the data.js authority catalog, grouped into
Mainland and Free Zone. Choosing Other reveals a required text input; the chosen
or typed value is saved in the existing LicenseAuthority field. Existing custom
values are preserved and displayed under Other.
Admin emails include country name/code, city, and state name/code from the saved
customer details.

Supporting documents include Trade licence, VAT certificate, and Corporate
Certificate. Each accepts one optional PDF up to 5 MB, with replace, clear/undo,
and download. Admin emails include a download button for each stored document.
Before deploying this version on an existing database, run
backend/database/add-corporate-certificate.sql once to add
CorporateCertificateFilePath, then deploy/restart the backend and replace the
frontend build. The backend deployment archive includes the migration.

Choosing Other for City or State reveals a required free-text input (up to 100
characters). These values are saved as CityOther and StateOther. They appear
with those exact keys at the top level and in data in the encrypted admin review
payload only when the corresponding Other option is selected. Selecting a listed
city/state clears its previous custom value. Before deploying, run
backend/database/add-other-location-fields.sql once to add the two columns.
For the UAE, State lists only the seven emirates and does not offer Other.
Other countries retain the State Other option and its free-text input.

The optional npm run serve command serves static React files through app.js;
production IIS can serve build directly without Node on the frontend.

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

### Img Cdn
Some of the images stream form this service with yellaung@mesoft.ae [https://imagekit.io/]

### Multi-Language Support
npm install i18next --legacy-peer-deps
npm install i18next-browser-languagedetector --legacy-peer-deps
