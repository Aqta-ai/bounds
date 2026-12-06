# bounds

[![Live App](https://img.shields.io/badge/Live_App-009E60?style=for-the-badge)](https://bounds.aqta.ai/)
[![Gemma 4 inside](https://img.shields.io/badge/Gemma%204-inside-4A6B62?style=for-the-badge)](https://www.npmjs.com/package/bounds-gemma)
[![Apache--2.0 engine](https://img.shields.io/badge/Engine-Apache--2.0-blue?style=for-the-badge)](https://www.npmjs.com/package/bounds-gemma)

**Bounds scans its own output for every value you chose to redact and signs the result. It cannot show that nothing was missed, so review every page.**

Detection runs on your device and, when you run Bounds locally with Ollama, contextual PHI detection with Gemma 4, so the document never has to leave the machine that opened it. After redaction, anyone can check the signed record against the output file offline with a ninety-line script.

```text
document ──► regex · BERT NER · OCR · faces · Gemma 4 (local Ollama) ──► candidate spans
                                                                            │  in-corpus guardrail, confidence threshold, human review
                                                                            ▼
                                                                    rasterised PDF
                                                                            │
                                            residual text scan · PDF object scan · rendered OCR scan · metadata scan
                                                                            │
                                                                            ▼
                                                    verification block ──► Ed25519 signature ──► bounds-verify, offline
```

**Precisely:** layers 1 to 4 run in the browser; the Gemma 4 pass runs through a local Ollama daemon and is absent without one. Nothing in the redaction path sends document content to a server.

Bounds finds and redacts personal information in PDFs using on-device AI. No account. Document content never leaves your device. On first use the app downloads model files and OCR language packs from Hugging Face and tessdata.projectnaptha.com; those requests carry no document content. Works offline once your language packs are downloaded.

> **Optional Gemma 4 layer.** Bounds has four detection layers in your browser, plus an optional layer powered by Google's Gemma 4 E2B when you run Bounds locally with Ollama. It detects health details written in prose (diagnoses, medications, treatments), for review before redaction, and it runs without sending document bytes anywhere. Preferred path: local Ollama (`gemma4:e2b`). An in-browser WebLLM path is wired for `gemma-4-E2B-it-q4f16_1-MLC` and activates when that MLC build is available; until then, without Ollama the other four layers run alone (no silent fallback to older Gemma).
>
> The Gemma 4 pipeline is published as a standalone Apache-2.0 package, [bounds-gemma on npm](https://www.npmjs.com/package/bounds-gemma). Install it with `npm i bounds-gemma` and run the same contextual PHI detection against your own pipelines. It runs through a local Ollama daemon; nothing is sent to a server.


![Bounds: upload, four detections, redaction, the output scan, and the offline check](docs/media/output-scan.gif)

*Twelve seconds of the live app: detections, redaction, then the output file is scanned and the result signed into the record. Recorded on bounds.aqta.ai, nothing staged.*

---

## Features

- **Four detection layers in your browser, plus an optional Gemma 4 layer when you run Bounds locally with Ollama**: regex patterns, BERT NER (10 trained languages with cross-lingual transfer across mBERT's 104-language pretraining corpus), Tesseract OCR (100% word accuracy on a 42-word synthetic test page, 97.6% on a rotated, noisy JPEG copy of it; `scripts/test-ocr-accuracy.mjs`), face detection, **and, optionally, Gemma 4 for health details written in prose (measured in [`eval/`](eval/): span recall 0.97, precision 0.78 on a labelled synthetic set in English, French and German; precision is enforced by the in-corpus substring guardrail, so surviving spans are byte-identical to the source text)**
- **Gemma 4, Ollama-first**: contextual layer uses `gemma4:e2b` on a local Ollama daemon when available. WebLLM (`gemma-4-E2B-it-q4f16_1-MLC`) is wired and turns on when the MLC build is published; until then, without Ollama the other four layers run alone. No silent substitute of older Gemma.
- **Encrypted vault**: restore the original values (not the file) with your `.key`
- **Works offline**: layers 1-4 (regex / BERT / OCR / faces) run in-browser via WebAssembly + WebGPU; the Gemma 4 layer runs on a local Ollama daemon. Airplane mode after your language packs and models have downloaded.
- **Batch processing**: drop multiple PDFs at once
- **Audit trail**: timestamped JSON log with no document content
- **Multilingual UI**: EN, DE, FR, ES, IT, PT, NL, PL, GA, TH
- **Chrome extension**: offers a reminder before you upload a PDF; it does not read or send the file

---

## Why Gemma 4

Regex and named-entity recognition handle structured identifiers well: phone numbers, social-security numbers, medical-record numbers, dates of birth. Health details written in prose are harder: a sentence that names a diagnosis without a label, a paragraph that mentions a medication in passing, an aside about a "therapist" or "insulin pump" that could point to a patient. The optional Gemma 4 layer detects health details written in prose (diagnoses, medications, treatments), for review before redaction. It can miss details, so review every page.

Bounds uses Gemma 4 E2B (int4 quantised, ~1.5 GB on disk) as the contextual layer over the other four detectors. Three guardrails constrain it:

1. **In-corpus verification**: every Gemma-emitted span must be a byte-identical substring of the page text after Unicode NFC normalisation. Model hallucinations and paraphrases are dropped silently.
2. **Confidence floor of 0.75**: tuned for healthcare; below this, candidates are omitted before reaching the review panel.
3. **Default-off in the review UI**: every Gemma detection arrives with `enabled: false`. The reviewer opts in per item.

Document text never leaves your device. The contextual layer routes through your local Ollama daemon at `localhost:11434` when one is present. Without Ollama, the other four layers run alone until an MLC WebLLM build of Gemma 4 is available; the in-browser path is already wired for `gemma-4-E2B-it-q4f16_1-MLC` (one-time ~1.5 GB download, cached in IndexedDB after).

For the architecture in detail, the [bounds-gemma package](https://www.npmjs.com/package/bounds-gemma) ships the worker, the parser and the system prompt with source maps. The toolkit's source repository, with its tests and a runnable Ollama smoke-test example, is private for now and shared on request.

---

## Quick Start

```bash
npm install
npm run dev
```

On first use, the BERT NER model (~179 MB) downloads once and caches in the browser. The Gemma 4 contextual layer requires a local Ollama daemon with `ollama pull gemma4:e2b` (~7 GB); without it the other four layers run alone. Subsequent runs are instant.

```bash
npm run build       # Production build
npm test            # Unit tests
npm run preview     # Preview production build
```

---

## How It Works

1. **Upload** a PDF (or drop multiple)
2. **Review** AI-detected PII: names, addresses, emails, IBANs, dates of birth, health data, and more. Gemma 4's contextual detections appear with their reason text and default-off, ready for you to opt in per item.

   ![Review step: four detections, each with its category, and the page preview with the boxes drawn](docs/media/review-detections.png)

3. **Export** four files:

| File | Purpose |
|---|---|
| `*-redacted.pdf` | Pages Bounds redacts are flattened to images; pages without detections are copied as they are, including annotations and attachments. Filled form fields are not checked. Review before sharing |
| `*.bounds` | Encrypted redaction map |
| `*.key` | AES decryption key: keep this secret |
| `*-audit.json` | Signed redaction record: what was selected for removal, the SHA-256 of the redacted PDF, and the result of the output scan, under an Ed25519 signature |

To restore original values, drag the `.bounds` and `.key` files into the Restore panel.

### Output scan

Bounds scans its own output for every value you chose to redact and signs the result. It cannot show that nothing was missed, so review every page.

A redaction that merely looks redacted is the classic failure in this category: a black box drawn
over text that a copy-paste recovers. Bounds rasterises every page that carried a detection, so
the text layer is gone by construction. A claim is not a check, so before the record is signed
Bounds scans the **output file itself**:

| Check | What it does |
|---|---|
| `residual_text_scan` | Extracts the text of every output page and confirms none of the redacted strings can be found in it, and the regex detectors find no further matches in the redacted categories |
| `pdf_object_scan` | Confirms pages that carried detections expose no text objects at all |
| `rendered_ocr_scan` | Renders each redacted page to an image, runs OCR on it, and confirms none of the redacted strings can be read back, and that no OCR word touching a box's edge is a leading or trailing fragment of the span the box was meant to cover (a lone "M" beside a box that covers "aire") |
| `metadata_scan` | Confirms the document metadata (title, author, subject, keywords, producer, creator) carries none of the redacted strings |

The result is written into the signed record as a `verification` block, PASS or FAIL per check,
with a count of findings. If no items were selected, each check records `NOTHING_TO_CHECK` instead of PASS. Findings name the category and the page, never the text. A record
without the block, or with a FAIL in it, says so; the scan is never omitted to look cleaner.
Spans shorter than six characters once normalised are not searched for in OCR output (a year or
an initial would match unrelated text) but are still held to the exact-text and metadata scans.

Boxes are placed from per-glyph positions measured with the page's own font, not from an
average character width; an earlier build drifted on proportional fonts and could leave the
first or last glyph of a span standing, which the whole-span search above could not see. The
fragment check exists so that class of failure now fails the record instead of passing it.

![Export step: the output scan result, PASS, one redacted page rendered and OCR'd, 104 characters read back, four spans checked](docs/media/output-scan.png)

### Verify without Bounds

Anyone holding the record and the redacted PDF can check both with no Bounds account, no Bounds
server and no network:

```bash
node scripts/bounds-verify.mjs record.json redacted.pdf
```

```text
SCHEMA       PASS   bounds-redaction-receipt/v1
SIGNATURE    PASS   Ed25519, key 3kq9…
FILE HASH    PASS   sha256 7d8f…
RESIDUAL     PASS   bounds-residual-scan/v2: 2 page(s) OCR'd, 9 span(s), 0 findings
```

![bounds-verify output: SCHEMA, SIGNATURE, FILE HASH and RESIDUAL all PASS; the record holds, nothing was contacted](docs/media/bounds-verify.png)

The verifier is ninety lines of Node with one dependency (`tweetnacl`). It checks the signature
over the canonical JSON of the record, the fingerprint against the embedded key, the SHA-256 of
the PDF against the record, and that every scan in the `verification` block is PASS. Change one
field of the record, or one byte of the PDF, and it says so. `npm run verify -- record.json
redacted.pdf` does the same from the repo.

---

## Self-Hosting

Bounds is fully static. Serve `dist/` from any host with these headers:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

Works on Vercel, Cloudflare Pages, Nginx, Docker. No backend required. Layers 1-4 use WebGPU + cross-origin isolation in the browser; the Gemma 4 contextual layer uses Ollama when present. The WebLLM path requires an MLC Gemma 4 build and COOP/COEP; until that build is published, absence of Ollama means layers 1-4 only.

---

## Technology, and where the privacy boundary sits

**Google.** Gemma 4 E2B (through the standalone `bounds-gemma` package) proposes contextual PHI spans that regex and NER tend to miss: inline diagnoses, medications in prose, treatments, indirect health context, sensitive social context, genetic references. Each span carries a category and a confidence; the deterministic engine decides and removes; Gemma never touches the PDF.

**NVIDIA.** Ollama uses an NVIDIA GPU for the Gemma pass when one is present (CUDA on Linux and Windows; Apple silicon otherwise). The evaluation harness in [`eval/`](eval/) runs the shipped prompt and acceptance rules against a labelled synthetic set and reports span-level recall and precision per category; results are recorded in [`eval/results/`](eval/results/) with the hardware they ran on, and nothing is claimed for hardware it has not run on. The current result is from Apple silicon; a notebook for a Google Colab T4 run is in the same folder and its result will be committed when it has been run.

**The boundary.** Document bytes never leave the machine as part of redaction. Evaluation uses synthetic narratives only, never real documents. The four residual checks and the signature are computed locally; the verifier needs no network.

## Related projects

- **[bounds-gemma on npm](https://www.npmjs.com/package/bounds-gemma)**: the Gemma 4 contextual PHI pipeline as a standalone Apache-2.0 package. Worker, parser, system prompt. `npm i bounds-gemma`. Source repository private for now, shared on request.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Licence

The source code is licensed under the [Apache-2.0 Licence](LICENSE). See [NOTICE](NOTICE) for third-party attributions (Google Gemma 4, HIPAA Safe Harbor categories).

"Bounds" is a trademark of Aqta Technologies Ltd and is not covered by the Apache-2.0 Licence. You may fork and modify the code, but you may not use the Bounds name or logo to market a derivative product.
