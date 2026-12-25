<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/media/bounds-dark.png">
  <img src="./docs/media/bounds-light.png" width="100%" alt="Bounds. Redact PDFs in your browser. Your file never leaves your device. A browser window with one piece of text blacked out.">
</picture>

<p align="center">
  <a href="https://bounds.aqta.ai/"><strong>Try Bounds</strong></a> ·
  <a href="https://www.npmjs.com/package/bounds-gemma">bounds-gemma on npm</a> ·
  <a href="#verify-without-bounds">Verify a record</a>
</p>

# Bounds

**Redact PDFs in your browser. Your file never leaves your device.**

Bounds scans its own output for every value you chose to redact and signs the result. It cannot show that nothing was missed, so review every page. Anyone can check the signed record against the output file offline.

## Why Bounds

- **Your file never leaves your device.** Detection and redaction run in the browser. No upload, no account. On first use the app downloads model files and OCR language packs from Hugging Face and tessdata.projectnaptha.com; those requests carry no document content.
- **It looks beyond patterns.** Four detection layers in your browser, plus an optional Gemma 4 layer when you run Bounds locally with Ollama. It detects health details written in prose (diagnoses, medications, treatments), for review before redaction.
- **It scans its own output.** The output file is scanned four ways before the record is signed.
- **Anyone can check the record.** A short script verifies the record and the PDF with no network.

## How it works

1. **Drop in one or more PDFs.**
2. **Review the detections:** names, addresses, emails, IBANs, dates of birth, health details. Each one has a category, and Gemma 4 suggestions start switched off until you accept them.
3. **Export four files:**

| File | What it is |
|---|---|
| `*-redacted.pdf` | Pages Bounds redacts are flattened to images; pages without detections are copied as they are, including annotations and attachments. Filled form fields are not checked. Review before sharing |
| `*-audit.json` | The signed record: what was selected for removal, the PDF's SHA-256 and the scan results |
| `*.bounds` | Encrypted map of the original values |
| `*.key` | The key that restores them. Keep it secret. |

![Review step: four detections with their categories and the page preview](docs/media/review-detections.png)

## Detection layers

Four layers run in your browser. An optional Gemma 4 layer runs through a local Ollama when you run Bounds locally.

| Layer | Finds | Runs |
|---|---|---|
| Patterns | Emails, phone numbers, IBANs, ID numbers | Browser |
| BERT NER | Names, places, organisations in 10 languages | Browser |
| OCR | Text inside scanned pages and images | Browser |
| Faces | Faces in photos | Browser |
| Gemma 4 (optional) | Health details written in prose (diagnoses, medications, treatments), for review before redaction | Local Ollama, when present |

On a labelled synthetic set in English, French and German, the Gemma 4 layer reached span recall 0.97 and precision 0.78 ([`eval/`](eval/)). Every span it suggests must appear word for word in the page text, or it is dropped. Without Ollama, the other four layers run on their own.

## Output scan

A black box drawn over text that copy and paste can still recover is the classic redaction failure. Bounds flattens every page that had a detection, then scans the output file before signing:

| Check | Confirms |
|---|---|
| Text scan | None of the redacted strings can be extracted from the output, and the regex detectors find no further matches in the redacted categories |
| Object scan | Redacted pages carry no text objects |
| OCR scan | None of the redacted strings can be read back from the rendered page, and no OCR word at a box edge is a leftover fragment of a redacted span |
| Metadata scan | Title, author and other fields carry none of the redacted strings |

Each check is written into the record as PASS or FAIL. If no items were selected, each check records `NOTHING_TO_CHECK` instead of PASS. A failure is recorded, never hidden.

## Verify without Bounds

```bash
node scripts/bounds-verify.mjs record.json redacted.pdf
```

```
SCHEMA       PASS   bounds-redaction-receipt/v1
SIGNATURE    PASS   Ed25519, key 3kq9…
FILE HASH    PASS   sha256 7d8f…
RESIDUAL     PASS   2 page(s) OCR'd, 9 span(s), 0 findings
```

About ninety lines of Node with one dependency. Change one field of the record or one byte of the PDF, and it fails.

## Run it locally

```bash
npm install
npm run dev
```

The name-detection model (about 179 MB) downloads once and is cached. For the Gemma 4 layer, install [Ollama](https://ollama.com) and run `ollama pull gemma4:e2b`.

```bash
npm test          # unit tests
npm run build     # production build
npm run verify -- record.json redacted.pdf
```

**Self-hosting:** Bounds is fully static. Serve `dist/` from any host with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`.

## Also included

- Encrypted vault (AES-256-GCM): restore the original values (not the file) with your `.key`
- Batch processing
- Interface in English, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Irish and Thai
- A Chrome extension that offers a reminder before you upload a PDF; it does not read or send the file

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Contributions welcome: [CONTRIBUTING.md](CONTRIBUTING.md).

"Bounds" is a trademark of Aqta Technologies Limited. You may fork and modify the code, but not market a derivative product under the Bounds name or logo.

Made by [Aqta](https://aqta.ai) in Dublin.
