# Money Ledger

A single-page ledger for money you hold on someone else's behalf: deposits in, spends
made for them with the payment proof attached, and a running balance per person. It
runs from one file, `index.html`, with no build step and no server of its own.

## What it does

- People ("members") each get a running balance; every entry is a deposit or a spend.
- A spend can carry a screenshot of the payment. The screenshot is read on the device
  with tesseract.js, using a small `upi` model for Indian UPI receipts and `eng` as a
  second pass, and the amount, payee and reference it finds are offered for review
  before anything is saved.
- Amounts, dates and notes are editable; the theme follows the system and can be
  toggled.

## Where the data lives

- Entries and settings: `localStorage` under `money-ledger-v1`.
- Screenshots: IndexedDB database `money-ledger-img`.
- Nothing is uploaded. There is no account and no server, so clearing site data for the
  page clears the ledger. Use **Download backup** (entries and screenshots) or **Download statement** (CSV) in the app before doing that, and **Restore from backup** to bring it back.

## Running it

Any static server works; opening the file directly from disk does not, because the app
fetches its OCR model:

```
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Offline use

`sw.js` precaches the shell (`/`, `index.html`, `manifest.webmanifest`, `icon.svg`) on
install and caches same-origin files as they are used. The OCR engine comes from
jsdelivr and the `upi` model from the project site; both are cached after the first
online use, so a screenshot can still be read on a later offline run.

The service worker is not registered by the page yet: `index.html` still needs the
registration snippet. Until that lands the worker does nothing, and the app needs a
network for its first load.

## Android build

`.github/workflows/android.yml` unpacks `android-project.b64`, assembles the web assets
into the Android project, signs and builds an APK, and publishes it. The OCR fixtures
under `ci-fixtures/` are the sample receipts that build uses to check the parser.
