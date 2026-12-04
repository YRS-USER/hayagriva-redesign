# Hayagriva Solutions redesign

Home uses the existing mortgage hero photo. Each active page hero has a distinct relevant photograph; photo sources are listed in assets/images/IMAGE-CREDITS.md. Remote Unsplash photos need an internet connection.

Services and all five service details are on service.html with in-page anchors. Previous service URLs redirect to their matching section. FAQs are embedded on contact.html; the standalone faq.html page has been removed. The Contact page includes the office map.

The team page and its footer link have been removed. Home and About statistics are set in assets/js/company-stats.js (figures supplied by the business).

Run locally with XAMPP at http://localhost/hayagriva/. The contact form requires PHP mail configuration.

The Why Choose Us page has been removed; its content is on the Home page and feature.html redirects there.
The EMI calculator is on the Home page (assets/js/site.js, setUpEmiCalculator); calculator.html redirects there.
Colours follow hayagrivasolutions.com: primary #355EFC, dark #011A41, light #DFE4FD.
The unused watermarked originals in assets/images do not need to be uploaded.

## Enquiry email setup

- `mail.php` sends through the SMTP account in `mail-config.php` using PHPMailer (`vendor/`).
- Create `mail-config.php` from `mail-config.example.php`. It holds the mailbox password and is excluded from Git.
- Upload `mail.php`, `mail-config.php` and the whole `vendor/` folder to the server.
