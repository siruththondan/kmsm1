# கருணாமிர்த சாகரம் — முதற் புத்தகம் (KMSM Book 1)

Public reading edition of *Karunamirtha Sagaram, Book I: On Srutis* by M. Abraham Pandither (Tanjore, 1917),
served at **https://siruththondan.in/kmsm1/**.

The text was transcribed from the scan in the Tamil Virtual Academy digital library (நூல் 10388).
Thanks to the Tamil Virtual Academy for making this book public.
The transcription is not fully verified, so numbers or spellings may be wrong in places.
Corrections: admin@siruththondan.in.

## What is here

| Path | Content |
| --- | --- |
| `index.html` | Book plate, downloads, thanks and caution notes, full contents |
| `chapters/NN-*.html` | One page per chapter (33), reflowed text with print page numbers |
| `downloads.html` | Digitized edition (PDF, EPUB), link to the TVA scan, source and edition note |
| `css/styles.css`, `js/app.js` | All styling and behaviour (no framework, no trackers) |
| `data/book.json` | Metadata, downloads, TVA link, chapter manifest |
| `data/search-index.json` | Search text; fetched only when a reader first opens search |
| `fonts/`, `img/` | Self-hosted fonts (OFL), figures from the book |

The site is plain static HTML with relative links, so it works under `/kmsm1/` or any other path, and it reads fine with JavaScript off.

## Rebuilding

The pages are generated from the proofread page data in the `kmsm` working folder (not part of this repo):

```sh
cd ~/Documents/Gokul/kmsm
python3 pipeline/scripts/site_kmsm.py --out ../kmsm1
```

Settings live at the top of `pipeline/scripts/site_kmsm.py`:

- **Chapters:** `CHAPTERS` holds one row per chapter (slug, part, first and last scan page, title). Add or split a row, then rebuild. The ranges must cover every page exactly once; the script checks this.
- **Downloads:** `BOOK["downloads"]` holds the `href` and the source file used for the size. You can also edit `data/book.json` directly. The pages pick up a changed `href`, format or size from it at load time.
- **TVA link:** `BOOK["tva"]["url"]`, or `tva.url` in `data/book.json`.

The CSS and JS sources are `pipeline/site/styles.css` and `pipeline/site/app.js`. The build copies them here.