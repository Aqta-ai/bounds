<p align="center">
  <a href="https://bounds.aqta.ai/"><strong>Try Bounds</strong></a> ·
  <a href="https://www.npmjs.com/package/bounds-gemma">bounds-gemma on npm</a> ·
  <a href="#verify-without-bounds">Verify a record</a>
</p>

# Bounds

**Redact PDFs on your own device, and prove the information is really gone.**

Most redaction tools ask you to trust that the text was removed. Bounds scans its own output, signs the result, and lets anyone check it offline.

![Bounds: detections, redaction, the proof-of-removal scan and the offline check](docs/media/proof-of-removal.gif)

*Twelve seconds of the live app at bounds.aqta.ai.*

## Why Bounds

- **Nothing leaves your machine.** Detection and redaction run in the browser. No upload, no account, no server.
- **It finds what patterns miss.** Five detection layers, including Gemma 4 for health details written in plain sentences.
- **It proves the removal.** The output file is scanned four ways before the record is signed.
- **Anyone can check it.** A short script verifies the record and the PDF with no network.

## How it works

1. **Drop in one or more PDFs.**
2. **Review the detections:** names, addresses, emails, IBANs, dates of birth, health details. Each one has a category, and Gemma 4 suggestions start switched off until you accept them.
3. **Export four files:**

| File | What it is |
|---|---|
| `*-redacted.pdf` | Safe to share: redacted pages are flattened to images |
| `*-audit.json` | The signed record: what was removed, the PDF's SHA-256 and the scan results |
| `*.bounds` | Encrypted map of the original values |
| `*.key` | The key that restores them. Keep it secret. |

![Review step: four detections with their categories and the page preview](docs/media/review-detections.png)

## Five detection layers

| Layer | Finds | Runs |
|---|---|---|
| Patterns | Emails, phone numbers, IBANs, ID numbers | Browser |
| BERT NER | Names, places, organisations in 10 languages | Browser |
| OCR | Text inside scanned pages and images | Browser |
| Faces | Faces in photos | Browser |
| Gemma 4 | Diagnoses, medication and other health context in prose | Local Ollama, when present |

On a labelled synthetic set in English, French and German, the Gemma 4 layer reached span recall 0.97 and precision 0.78 ([`eval/`](eval/)). Every span it suggests must appear word for word in the page text, or it is dropped. Without Ollama, the other four layers run on their own.

## Proof of removal

A black box drawn over text that copy and paste can still recover is the classic redaction failure. Bounds flattens every page that had a detection, then checks the result before signing:

| Check | Confirms |
|---|---|
| Text scan | None of the removed text can be extracted from the output |
| Object scan | Redacted pages carry no text objects |
| OCR scan | None of the removed text can be read back from the rendered page, not even a leftover letter at a box edge |
| Metadata scan | Title, author and other fields carry none of the removed text |

Each check is written into the record as PASS or FAIL. A failure is recorded, never hidden.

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

- Reversible redaction with an AES-256-GCM encrypted map
- Batch processing
- Interface in English, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Irish and Thai
- A Chrome extension that reminds you to review a PDF before uploading it, with a link to the app

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Contributions welcome: [CONTRIBUTING.md](CONTRIBUTING.md).

"Bounds" is a trademark of Aqta Technologies Limited. You may fork and modify the code, but not market a derivative product under the Bounds name or logo.

Made by [Aqta](https://aqta.ai) in Dublin.
