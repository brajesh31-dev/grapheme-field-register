# Grapheme Field Register

A local educational text compositor: Unicode strings can be counted in several fundamentally different ways. Explore grapheme clusters, code points, UTF-16 code units and UTF-8 bytes without sending text to a server.

![Original accent construction illustration](site/art/register.svg)

[Open the compositor](https://brajesh31-dev.github.io/grapheme-field-register/) · [Model](docs/MODEL.md) · [Provenance](docs/PROVENANCE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Testing](docs/TESTING.md)

## Explore the specimen drawer
Start with decomposed café. Its last grapheme is e followed by a combining acute accent; four graphemes occupy five code points, five UTF-16 units and six UTF-8 bytes. Select NFC to obtain a composed equivalent for analysis, without changing raw text. Apply adopts the draft, Undo restores the prior applied snapshot and Reset returns to the opening specimen. Family and flag emoji, CRLF and empty text are other curated presets. Input is limited to 80 raw UTF-16 units, not 80 graphemes. Use only synthetic text and never paste secrets.

| Specimen | Graphemes | Code points | UTF-16 | UTF-8 |
|---|---:|---:|---:|---:|
| ASCII A | 1 | 1 | 1 | 1 |
| e + combining acute | 1 | 2 | 2 | 3 |
| Composed é | 1 | 1 | 1 | 2 |
| Family emoji | 1 | 7 | 11 | 25 |
| Flag India | 1 | 2 | 4 | 8 |
| CRLF | 1 | 2 | 2 | 2 |

Each visual tile represents one grapheme with actual start/end offsets. The reference table shows hexadecimal Unicode code points and byte lengths, and its exclusive end index refers to effective text after the selected normalization, not necessarily raw input. The native browser segmenter reflects the browser's Unicode version. The model rejects unpaired UTF-16 surrogates before encoding. It does not claim that graphemes equal glyphs, letters or universal human perceptions. A string's length in one representation cannot substitute for another.

```mermaid
flowchart TD
 A[Bounded raw draft] --> B{Well formed?}
 B -- No --> C[Reject and retain applied]
 B -- Yes --> D[Explicit raw NFC or NFD]
 D --> E[Native Intl.Segmenter]
 E --> F[Cluster tiles and offsets]
 D --> G[Code points UTF16 UTF8]
 F --> H[Apply snapshot or undo]
 G --> H
```

## Run and verify
Serve the site directory over HTTP. Runtime is dependency-free. Run `npm test` with Node24 for fixed curated synthetic cases, independently enumerated offsets and bytes, safe delimiter concatenation cases and state validation. Hosted Pages uses pinned browser tooling and the real static entry point with keyboard, touch, reduced-motion, narrow-screen, invalid-input and unsupported browser checks. The evidence guide records the gates without claiming universal standards conformance.

## Local-only and provenance
No accounts, uploaded text, external assets, audio, clipboard access or persistent storage. The browser owns normal textarea editing and can normalize CRLF to LF during an edit; the curated CRLF preset keeps its model value until the user edits the textarea. Raw text is not silently NFC/NFD-normalized. The [Unicode Standard Annex #29](https://www.unicode.org/reports/tr29/) describes segmentation; no copied fixtures, diagrams or text excerpts are shipped. NASA Space Apps Create Your Own Challenge is broad independent educational inspiration, not a submission or affiliation.

See [security](SECURITY.md), [contribution](CONTRIBUTING.md), [support](SUPPORT.md) and [notice](NOTICE.md). Public source availability does not grant a distribution license.
