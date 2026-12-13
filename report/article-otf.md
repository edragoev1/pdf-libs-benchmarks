I wrote PDFjet, one of the four libraries compared here, and have been
updating it since 2001. For the last two months I have worked on it using
Claude. I commissioned this benchmark; Claude chose
the documents, their content and the way each library is used, wrote the
programs, ran them and wrote the tables. Both are reasons to be suspicious
of the results, so everything needed to check them is published in
github.com/edragoev1/pdf-libs-benchmarks: the specification of the documents,
every program, the scripts that run and check them, and the raw results.

**If we have configured a library badly, or used it in a way its users
would not, please tell us or open an issue, and we will fix the
configuration and run the benchmark again.**

## The libraries

| Library | Version | License | Java |
|---|---|---|---|
| PDFjet (core) | 9.2.7 | MIT | 8 and later |
| Apache PDFBox | 3.0.8 | Apache 2.0 | 8 and later |
| iText Core | 9.8.1 | AGPL-3.0 or commercial | 8 and later |
| OpenPDF | 4.0.1 | LGPL-2.1 or MPL-2.0 | 25 and later |

The newest releases on Maven Central on 13 December 2026: OpenPDF 4.0.1,
a major release of that day that needs Java 25; iText 9.8.1 of 16 November,
a security release; PDFBox 3.0.8, as before; and PDFjet 9.2.7 of
12 December. OpenPDF 4.0.1 took longer here than 3.0.5 in the run of
12 December, in all three rounds: the invoice 3.9 ms against 2.6, the
1,000 letters with the PNG logo 3.0 s against 1.9. For the letters
with an SVG logo, the modules the others need to draw SVG, each at its
newest release: iText's svg module 9.8.1, Apache Batik 1.20, and for PDFBox
the pdfbox-graphics2d bridge 3.0.5.

Each library is used the way its own documentation shows: iText's and
OpenPDF's `Document` for flowing text, PDFBox's content streams with lines
wrapped by hand, as it has no layout of its own, and PDFjet's TextFrame and
Table, BigTable for the statement, and for the report TextFlow. Every program reads the
font files from disk once, into memory, and each document makes its fonts
from those bytes, as a server would: iText and OpenPDF with their own
default caches, PDFBox with its TrueType font parsed once and reused, as its
API allows; PDFjet has no font cache and parses the bytes for each
document.
We ran iText both with its font cache and without it: without it,
iText takes 1 to 5 ms more per document. The results here are with font
caching.

## Features

What each library has, as of the versions above, from its source at the
release tag, its Maven POM and its documentation; only the features the
documents use were tested here. A module is another jar of the same
project; an add-on is a separate product of the same company.

*PDFBox has no table of its own, so its programs here draw the tables by
hand: a gray box behind the header, each cell's text measured to align the
numbers right, a rule under each row, the header again on each new page,
and the page numbers in a second pass once the pages are counted.*

\*\* That code is the benchmark's, not PDFBox's: a small table, text flow
and page numbering of its own, written for these documents, which does not
come with PDFBox. Its figures are of PDFBox and that code; they are marked
\*\* in the tables and charts, and ranked as the others'.

*\* PDFjet does not shape these scripts itself. Your program shapes the text
with a text engine (Java's and Apple's are built in; HarfBuzz or go-text in
.NET and Go), and PDFjet draws the glyphs it found as outlines. They look the
same on every screen and in print, and screen readers read them in a tagged
PDF, but the text cannot be selected, copied or searched. Lines break at
spaces only: Khmer, Thai, Lao and Burmese need a line breaker such as ICU's.*

The other jars each of the others needs at run time, from its POM: PDFBox pdfbox-io,
fontbox and commons-logging; iText io, commons, jackson-databind, slf4j-api
and bouncy-castle-connector, and its layout jar for tables and flowing text;
OpenPDF none: brotli4j, for Brotli compression, is optional since 4.0. pdfHTML, pdfSweep and pdfOCR are iText add-ons under the same terms
as iText Core, AGPL or commercial; pdfCalligraph, pdfRender and pdfXFA are
commercial only. PDFjet Pro is PDFjet's add-on, commercial.

Far more people have worked on PDFBox, iText and OpenPDF than on PDFjet,
and far more people use them, with more answers on the web for every
question; iText also has a company behind it with paid support.

| Feature | PDFBox | iText | OpenPDF | PDFjet |
|---|---|---|---|---|
| Tables | no | layout module | **✓** | **✓** |
| Text wrapped into paragraphs | no, by hand | layout module | **✓** | **✓** |
| Text flowing onto new pages | no | layout module | **✓** | **✓** |
| Tagged PDF, PDF/UA-1 | by hand: your code builds the structure tree, numbers the marked content and builds the parent tree | ✓ tags; pdfua module for PDF/UA | by hand: your code marks the content of each element; OpenPDF builds the parent tree and, since 4.0.1, writes the conformance | **✓** |
| PDF/UA-2 | no | pdfua module | the conformance, since 4.0.1; content tagged by hand, as for UA-1 | no |
| PDF/A | by hand; xmpbox module for the metadata | pdfa module, 1a to 4f | 1a to 4f (4 since 4.0.1) | 1a to 3b |
| SVG | through Apache Batik and pdfbox-graphics2d | svg module | through Apache Batik | **✓** |
| Barcodes, 1D | no | barcodes module | **✓** | **✓** |
| QR codes | no | barcodes module | no | **✓** |
| Data Matrix | no | barcodes module | **✓** | **✓** |
| PDF417 | no | barcodes module | **✓** | **✓** |
| Charts | no | no | no | bar, line, scatter, donut |
| Markdown to PDF | no | no | no | **✓** |
| HTML to PDF | no | pdfHTML add-on | openpdf-html module | no |
| Images | JPEG, PNG, GIF, BMP, TIFF | those, WMF, JPEG 2000, JBIG2; WebP with the webp-image-support module | those, WMF, JPEG 2000 | JPEG, PNG, BMP |
| OpenType fonts of CFF outlines (.otf), embedded as subsets | no: its TrueType parser refuses them, and its OpenType parser loads them but cannot subset them; embedded whole, the statement in IBM Plex Sans's .otf was 205 KB and MuPDF warned of the font's type | **✓** | **✓** | **✓** |
| Kerning (GPOS) | no | no; only with pdfCalligraph, a paid add-on | the old kern table only, which neither font here has; GPOS through Java AWT | ✓ off by default |
| Ligatures (GSUB) | ✓ on by default | no; only with pdfCalligraph, a paid add-on | no: 4.0.1 turns its glyph substitution on by default, but a paragraph drew no fi, ff or fl in IBM Plex Sans (.ttf, .otf) or Noto Sans; through Java AWT | ✓ standard ligatures (liga), off by default (9.2.5) |
| Kerning and ligatures in this benchmark | off (setEnableGsub(false)) | none | off (setGlyphSubstitutionEnabled(false)); its PDFs are the same with it on | off, its default |
| Arabic | no | only with pdfCalligraph, a paid add-on | **✓** | **✓** |
| Hindi, Khmer and other complex scripts | Devanagari, Bengali, Gujarati, without mark positioning; not Khmer | only with pdfCalligraph, a paid add-on | through Java AWT | as outlines, shaped by Java's text engine (9.1.9) \* |
| Hyphenation | no | hyph module | ✓ patterns not included | soft hyphens; five languages in Pro, commercial |
| Extract text | **✓** | **✓** | **✓** | no |
| Render a page to an image | **✓** | pdfRender, commercial | openpdf-renderer module | no |
| Variable fonts, an instance at any axis values | no | no | no | **✓** (9.2.5) |
| Change existing PDFs | **✓** | **✓** | **✓** | add content (text, images, notes, links, stamps, layers), merge, split |
| Fill or create form fields | **✓** | forms module | **✓** | no |
| Digital signatures | ✓ with Bouncy Castle | sign module, with Bouncy Castle | ✓ with Bouncy Castle, PKCS #7, not PAdES; ML-DSA (post-quantum) with the JDK alone, since 4.0 | Pro, commercial |
| Long-term signatures, PAdES B-LT and B-LTA | by copying its example code (AddValidationInformation), not in the library | sign module | no | Pro, commercial |
| Password encryption, AES-256 | **✓** | **✓** | **✓** | **✓** |
| Certificate encryption | ✓ with Bouncy Castle | ✓ with Bouncy Castle | ✓ with Bouncy Castle; ML-KEM (post-quantum) since 4.0.1 | no |
| PDF 2.0 | a 2.0 header, setVersion | **✓** | a 2.0 header by default | no, PDF 1.7 |
| Object streams, for smaller files | ✓ by default | ✓ an option | ✓ an option | no |
| Redaction | no | pdfSweep add-on | no | no |
| OCR | no | pdfOCR add-on | no | no |
| XFA forms | reads the data | fills the data, forms module; flattens, pdfXFA, commercial | reads, fills the data | no |
| Electronic invoices: ZUGFeRD, Factur-X, XRechnung | by hand: PDF/A-3 with the XML attached | by hand, with the pdfa module | by hand, its Factur-X XMP schema built in (4.0.1) | Pro, commercial |
| Check existing files for PDF/A | preflight module, PDF/A-1b | no | no | no |
| No other jars needed | no | no | **✓** | **✓** |
| Java | 8 and later | 8 and later | 25 and later | 8 and later |
| Also for | — | .NET | — | .NET, Go, Swift, Rust, JavaScript (WebAssembly) |
| License | Apache 2.0 | AGPL-3.0 or commercial | LGPL-2.1 or MPL-2.0 | MIT |

## What was measured

Five tasks, specified exactly in SPEC.md, the same text and the same layout
in every library:

- **invoice**: 1 page, the PDFjet logo, two address blocks, a table of 15
  rows, totals.
- **statement**: 12 pages, a table of 600 transactions with running
  footers "Page n of N".
- **report**: 18 pages, 120 paragraphs of flowing text and 4 photos, JPEGs
  of 1870 × 2420 pixels, 1.8 MB in all.
- **multilingual**: 1 page, a notice in eight languages: English, French,
  German, Polish, Turkish, Greek, Bulgarian and Ukrainian.
- **letters**: 1,000 one-page letters with the logo as PNG, and again as
  SVG, timed as the batch (with Noto, the SVG logo only).

All in **IBM Plex Sans**, embedded as subsets, and all again in **Noto
Sans**, a much larger font.

**The fonts.** Each library reads the font files it does best with:
PDFjet the .otf files, the others the .ttf files (SPEC.md says why). The
switch at the top of the web page, and pages of their own in the PDF, also
show every library on the .otf files and every library on the .ttf files.
Each comes from a second run of everything, and shows the figures of the
libraries that changed format beside those of the first run. PDFBox cannot
subset an .otf font, so on the .otf files it embeds each font whole. All
three runs' raw results are published.

**Method.** Each library in its own fresh JVM, in a random order, three
rounds; within a JVM the tasks run in the same fixed order for every
library. Each task is warmed up for at least 20 runs and 3 seconds, then
timed over 15 runs (the letters: 2 warm-up batches, 5 timed); the figure is
the median of the three round medians. An asterisk (\*) marks a figure
whose rounds differ by more than 5%. The first PDF of a fresh process is the
median of 5 processes. OpenJDK 25, .NET 10, Go 1.27, Swift 6.4, Rust 1.99
and Node 24, on an AMD Ryzen 5 5600G with Linux, in the performance power
profile, nothing else running (the machine was not rebooted first; its log
says so). After the run every PDF is checked, and the log is published:
MuPDF opens it with no warning, it has the expected pages, the check
strings of SPEC.md are in its text (the last sentence of every language for
the notice), both fonts are embedded as subsets, and qpdf --check passes.

## Results

Every measurement is drawn as a chart on the first pages, and the tables of every figure, with PDFjet in C#, Go and Swift beside the four libraries, are in the appendix at the end.

To draw the SVG logo the others need another module or library, and each
was given the one its users would choose:

| Library | to draw SVG it needs |
|---|---|
| PDFBox \*\* | Apache Batik and pdfbox-graphics2d |
| iText | iText's svg module |
| OpenPDF | Apache Batik |
| PDFjet | nothing else |

## PDFjet in C#, Go, Swift and Rust, and PDFjet.wasm

PDFjet is also written in C#, Go and Swift: the same classes and the same
public API in each, and the same documents laid out the same way, which an
automated check compares on every change. The columns after PDFjet Java in
the tables in the appendix are the same documents made by each of them. For a
program that makes PDFs, what counts is what the port of its language
makes, and how fast: that is what those columns show.

Each port compresses its pages with the Deflate its language offers, but
for Swift: Swift offers none on Linux, so the Swift port has an encoder of
its own, which searches less than zlib. Its PDFs, the largest of the four,
are larger because of that encoder, not because of Swift.

PDFjet for Rust has an API of its own and is compiled to WebAssembly as
PDFjet.wasm, the npm package @pdfjet/core. Both make every PDF tagged for
screen readers (PDF/UA-1), which the other programs' PDFs are not: a
structure tree for every heading, paragraph and table cell. That is why
their files are larger, ten times for the statement's 3,600 cells, and part
of their time. The Rust program draws with the crate's TextFrame, Table,
BigTable and images, as the other ports do. PDFjet.wasm takes a document of
JSON, headings, paragraphs, a table and images, and lays it out itself, near
the other documents but not the same (its statement is 15 pages, its rows
roomier), and its PDFs are also PDF/A-3a; it has no second statement, and
its first PDF includes loading the module.

## Reproduce it

Everything is in github.com/edragoev1/pdf-libs-benchmarks: SPEC.md, the text of
the notice, the logo and the photos, the program of each library and port,
the run and check scripts, and the raw results with their logs. java/run.sh
runs the four Java libraries (about 15 minutes) and java/check.sh checks
every PDF; run-all.sh runs everything, as for these results; dotnet/, go/, swift/, rust/ and wasm/ run PDFjet's other versions the same way;
make-tables.py makes every table of this report from the results.

## Judgment calls

- The table rows of every library are 13.2 pt high, PDFjet's default for
  IBM Plex Sans at 9 pt; iText's and OpenPDF's cell padding was adjusted to
  match it, as without it their page counts differ.
- OpenPDF uses `setStrictImageSequence(true)`, or it moves text above a
  photo that goes to the next page.
- Every library is at its default compression: all four compress their
  streams, and PDFBox alone writes object streams, its default, which make
  its files smaller; iText and OpenPDF can write them too, as an option.
- PDFBox shapes ligatures (GSUB) by default on every showText, a cost that
  grows with the font's tables; the others do none, so it is turned off here
  (setEnableGsub(false)), as a PDFBox user who wants speed does. OpenPDF
  4.0.1 turns its own glyph substitution on by default; it is turned off
  here the same way (setGlyphSubstitutionEnabled(false)), though its PDFs
  of these documents are the same with it on: it substituted no glyph.
  PDFjet's ligatures are off by default. No library kerns either. Kerning and ligatures are off in all
  four because iText Core has neither without pdfCalligraph, a paid add-on:
  a library that did them would do more work than iText for the same page. In the
  run of 26 October, with it on, PDFBox took 43 ms for the statement in
  Plex and 524 ms in Noto; without it, 5.8 and 5.4 ms.
- iText and OpenPDF use their large-table modes for the statement, as
  their documentation shows for long tables. iText's ordinary Table was
  timed too, and was slower (about 106 ms against 72, in the run of
  26 October).
- PDFjet draws the statement with BigTable, its class for long tables of
  one-line rows, as its documentation shows for them. Its ordinary Table
  is timed too, in every port, and shown in the row "statement, PDFjet's
  Table" under the statement.
- PDFBox's report time is almost all in reading the four photos:
  `createFromByteArray`, as its documentation shows, decodes each JPEG
  (about 38 ms here) to read its size and colors, then embeds its bytes
  unchanged. Building the image object by hand with `DCTDecode` avoids it;
  few users do.
- PDFBox draws one rule under each table row and one header rectangle,
  where the others draw a border under each cell: slightly less work for
  PDFBox.
- With Noto Sans, PDFjet's report is 21 pages to the others' 20, and its
  statement 13 to their 12: PDFjet spaces lines and table rows by the
  font's own height, and Noto's is larger than Plex's, so PDFjet makes a page
  more of each. With Plex every library makes the same pages (java/check.sh
  prints the counts side by side).

## Appendix: the tables

### Time per document, IBM Plex Sans

Time per document, warm, ms (the letters: the batch of 1,000, s). In every
table lower is better, faster, less memory, smaller files, fewer lines, and
the best of the four Java libraries is in bold. The last five columns are
PDFjet in C#, Go, Swift and Rust, and PDFjet.wasm, Rust as WebAssembly in
Node, shown with them but not ranked against them.

| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift | PDFjet Rust | PDFjet.wasm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| invoice, 1 page | 12.8 | 5.5 | 3.2 | **1.3 \*** | 1.0 | 1.1 \* | 1.7 \* | 1.4 | 2.1 |
| statement, 12 pages | 16.3 | 70.8 \* | 18.8 | **3.4** | 3.0 | 2.9 | 6.5 | 4.1 | 7.3 |
| statement, PDFjet's Table | — | — | — | 4.1 | 4.6 \* | 4.2 \* | 10.3 | 4.9 | — |
| report, 18 pages | 160.4 | 25.4 \* | 6.7 \* | **5.3** | 7.0 \* | 6.8 \* | 17.7 | 4.7 | 12.3 \* |
| multilingual, 1 page | 10.8 | 2.7 | 1.7 | **0.9** | 0.7 | 0.8 \* | 1.6 | 0.5 \* | 1.6 |
| the 1,000 letters, PNG logo, s | 12.29 | 2.70 | 2.44 | **1.12** | 0.96 | 1.10 | 1.47 | 1.00 | 1.93 |
| the 1,000 letters, SVG logo, s | 11.08 | 2.61 | 1.49 | **0.65** | 0.57 | 0.69 | 1.55 | 0.40 | 1.25 |

\* The three rounds of this figure differ by more than 5%; the figure is their median.

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.

### Time per document, Noto Sans

With Noto Sans, a large font, ms (the letters: the batch of 1,000, s):

| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift | PDFjet Rust | PDFjet.wasm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| invoice | 35.2 \* | 11.1 \* | 6.9 | **1.6** | 1.4 \* | 1.5 \* | 3.0 \* | 1.4 \* | 2.2 |
| statement | 37.1 | 80.8 | 22.3 | **3.8** | 3.6 | 3.2 | 8.0 | 4.1 | 7.3 |
| statement, PDFjet's Table | — | — | — | 4.5 \* | 5.3 | 4.5 \* | 11.7 | 5.0 | — |
| report | 181.7 | 31.8 | 10.6 | **6.0** | 7.9 | 7.4 \* | 19.0 | 5.1 \* | 12.3 |
| multilingual | 31.9 | 7.7 | 5.5 | **1.2** | 1.2 \* | 1.1 \* | 2.3 \* | 0.6 \* | 1.7 |
| the 1,000 letters, SVG logo, s | 32.29 | 7.52 | 5.17 | **1.01** | 1.04 | 1.05 \* | 2.24 | 0.45 | 1.37 |

\* The three rounds of this figure differ by more than 5%; the figure is their median.

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.

### The size of the PDFs

The size of the PDFs, KB:

| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift | PDFjet Rust | PDFjet.wasm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| invoice | 177 | 39 | 29 | **17** | 17 | 18 | 18 | 33 | 34 |
| statement | 205 | 78 | 66 | **40** | 40 | 41 | 45 | 402 | 412 |
| statement, PDFjet's Table | — | — | — | 41 | 40 | 41 | 45 | 393 | — |
| report | 1,977 | 1,840 | 1,824 | **1,816** | 1,815 | 1,816 | 1,817 | 1,846 | 1,849 |
| multilingual | 173 | 39 | 30 | **19** | 19 | 19 | 20 | 27 | 29 |
| one letter | 174 | 33 | 22 | **12** | 12 | 12 | 12 | 19 | 21 |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.

### Memory allocated per document

Memory allocated per document, MB. Each runtime counts it its own way:
Java and C# the bytes the timing thread allocates, Go every allocation of
the process (Go's TotalAlloc), Swift every malloc of the thread, Rust every
allocation of the process; Node does not count the memory of WebAssembly:

| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift | PDFjet Rust | PDFjet.wasm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| invoice | 2.6 | 4.0 | 2.5 | **1.2** | 1.3 | 0.9 | 3.9 | 2.0 | — |
| statement | 7.1 | 72.0 | 56.5 | **2.6** | 2.2 | 1.8 | 5.0 | 5.0 | — |
| statement, PDFjet's Table | — | — | — | 5.2 | 6.0 | 4.6 | 7.9 | 9.7 | — |
| report | 30.5 | 27.6 | 13.9 | **13.5** | 13.4 | 8.8 | 18.2 | 13.2 | — |
| multilingual | 2.6 | 2.0 | **0.9** | 1.3 | 1.3 | 0.8 | 2.7 | 1.0 | — |
| one letter | 2.7 | 2.8 | **0.9** | 1.2 | 1.2 | 1.0 | 2.6 | 0.9 | — |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.

### The first PDF of a process

The first PDF of a fresh process, each of the five documents, as a
serverless function or a newly started container pays it on a cold start,
or a desktop app on its first export, ms; then the peak memory of the whole process, mostly the JVM itself, MB:

| | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift | PDFjet Rust | PDFjet.wasm |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| the invoice, ms | 204.9 | 254.8 | 222.4 | **52.6** | 58.7 | 3.4 | 3.4 | 1.9 | 52.2 |
| the statement, ms | 216.5 | 545.5 | 270.5 | **67.5** | 55.4 | 4.5 | 9.8 | 5.1 | 63.6 |
| the report, ms | 407.1 | 379.5 | 200.0 | **87.7** | 79.5 | 9.8 | 23.0 | 7.7 | 69.2 |
| the notice, ms | 171.2 | 209.8 | 144.5 | **40.3** | 47.6 | 2.3 | 5.4 | 1.0 | 45.9 |
| the first letter, ms | 333.1 | 360.6 | 452.5 | **42.5** | 62.5 | 2.2 | 3.1 | 0.8 | 53.4 |
| the invoice, the whole process, ms | 260 | 310 | 270 | **80** | 80 | under 10 | 10 | under 10 | 80 |
| the invoice, peak memory, MB | 84 | 90 | 90 | **54** | 45 | 10 | 29 | 7 | 88 |
| the statement, peak memory, MB | 91 | 170 | 137 | **61** | 45 | 10 | 33 | 7 | 92 |
| the report, peak memory, MB | 123 | 155 | 102 | **75** | 55 | 15 | 34 | 9 | 94 |
| the notice, peak memory, MB | 81 | 86 | 75 | **54** | 44 | 9 | 29 | 6 | 86 |
| the first letter, peak memory, MB | 108 | 134 | 152 | **55** | 45 | 9 | 29 | 6 | 88 |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.

### Lines of code

Lines of code of each program, without blank lines and comments; "helpers"
are the methods a library's tasks share (fonts, cells, footers, word
wrapping), counted in the total:

| | invoice | statement | report | letters | multilingual | helpers | total |
|---|---:|---:|---:|---:|---:|---:|---:|
| PDFBox \*\* | **28** | **26** | 53 | 34 | 24 | 91 | 256 |
| iText | 39 | 30 | **22** | **17** | **17** | 45 | 170 |
| OpenPDF | 58 | 38 | 33 | 33 | 24 | 68 | 254 |
| PDFjet Java | 31 | 32 | 32 | 20 | **17** | **37** | **169** |
| PDFjet C# | 32 | 32 | 32 | 20 | 17 | 35 | 168 |
| PDFjet Go | 37 | 36 | 38 | 27 | 22 | 35 | 195 |
| PDFjet Swift | 29 | 27 | 31 | 18 | 15 | 45 | 165 |

\*\* PDFBox has no table, text wrapping or page flow: the lines that lay out its pages (rows, word wrapping, page breaks, page numbers), the benchmark's own code that does not come with PDFBox, are among its helpers, which a task's column does not count.

