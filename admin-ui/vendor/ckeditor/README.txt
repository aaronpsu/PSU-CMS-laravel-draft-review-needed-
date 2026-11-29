Put these two files here. Get them from the npm package or the self-hosted ZIP, NOT from cdn.ckeditor.com:
(the CDN build rejects licenseKey "GPL" with error license-key-invalid-distribution-channel)

  ckeditor5.umd.js
  ckeditor5.css

npm: in a temp folder run  npm install ckeditor5@49.0.0  then copy both files out of node_modules\ckeditor5\dist\ .
The site CSP only allows scripts/styles from the same origin, so they must live here.
License: started with licenseKey "GPL" (CKEditor 5 is GPL-2+ / commercial).
