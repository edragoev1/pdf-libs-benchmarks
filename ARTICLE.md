# Generating PDFs in Java: a reproducible benchmark of four libraries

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
| PDFjet (core) | 9.2.9 | MIT | 8 and later |
| Apache PDFBox | 3.0.8 | Apache 2.0 | 8 and later |
| iText Core | 9.8.2 | AGPL-3.0 or commercial | 8 and later |
| OpenPDF | 4.0.1 | LGPL-2.1 or MPL-2.0 | 25 and later |

The newest releases on Maven Central on 22 December 2026: OpenPDF 4.0.1,
a major release of 13 December that needs Java 25; iText 9.8.2 of 17
December, a security release; PDFBox 3.0.8, as before; and PDFjet 9.2.9 of
15 December, run on 22 December from its main branch, four commits after
the release (object streams for tagged PDFs and a Markdown fix, neither of
which changes the untagged PDFs of these programs). On the .ttf files, as in the run of 12 December, OpenPDF 4.0.1 took longer
than 3.0.5 did then, in all three rounds: the invoice 3.8 ms against 2.6, the
1,000 letters with the PNG logo 3.0 s against 1.9. For the letters
with an SVG logo, the modules the others need to draw SVG, each at its
newest release: iText's svg module 9.8.2, Apache Batik 1.20, and for PDFBox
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

*\* PDFjet does not shape these scripts itself: Java's own text engine,
java.awt.font, shapes them, and PDFjet draws the glyphs it found as
outlines. They look the same on every screen and in print, and each line is
marked with its text, which screen readers read in a tagged PDF. Viewers
differ in how they select and search it; PDF.attachText attaches the text
whole for anyone who needs it. Khmer, Lao and Burmese lines break between
words, with no spaces needed.*

The other jars each of the others needs at run time, from its POM: PDFBox pdfbox-io,
fontbox and commons-logging; iText io, commons, jackson-databind, slf4j-api
and bouncy-castle-connector, and its layout jar for tables and flowing text;
OpenPDF none: brotli4j, for Brotli compression, is optional. pdfHTML, pdfSweep and pdfOCR are iText add-ons under the same terms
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
| Tagged PDF, PDF/UA-1 | by hand: your code builds the structure tree, numbers the marked content and builds the parent tree | **✓** tags; pdfua module for PDF/UA | by hand: your code marks the content of each element; OpenPDF builds the parent tree and writes the conformance | **✓** |
| PDF/UA-2 | no | pdfua module | the conformance; content tagged by hand, as for UA-1 | no |
| PDF/A | by hand; xmpbox module for the metadata | pdfa module, 1a to 4f | 1a to 4f | 1a to 3b |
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
| Kerning (GPOS) | no | no; only with pdfCalligraph, a paid add-on | the old kern table only, which neither font here has; GPOS through Java AWT | **✓** off by default |
| Ligatures (GSUB) | **✓** on by default | no; only with pdfCalligraph, a paid add-on | no: its glyph substitution is on by default, but a paragraph drew no fi, ff or fl in IBM Plex Sans (.ttf, .otf) or Noto Sans; through Java AWT | **✓** standard ligatures (liga), off by default |
| Kerning and ligatures in this benchmark | off (setEnableGsub(false)) | none | off (setGlyphSubstitutionEnabled(false)); its PDFs are the same with it on | off, its default |
| Arabic | no | only with pdfCalligraph, a paid add-on | **✓** | **✓** |
| Hindi, Khmer and other complex scripts | Devanagari, Bengali, Gujarati, without mark positioning; not Khmer | only with pdfCalligraph, a paid add-on | through Java AWT | as outlines, through Java AWT \* |
| Hyphenation | no | hyph module | **✓** patterns not included | soft hyphens; five languages in Pro, commercial |
| Extract text | **✓** | **✓** | **✓** | no |
| Render a page to an image | **✓** | pdfRender, commercial | openpdf-renderer module | no |
| Variable fonts, an instance at any axis values | no | no | no | **✓** |
| Change existing PDFs | **✓** | **✓** | **✓** | add content (text, images, notes, links, stamps, layers), merge, split |
| Fill or create form fields | **✓** | forms module | **✓** | no |
| Digital signatures | **✓** with Bouncy Castle | sign module, with Bouncy Castle | **✓** with Bouncy Castle, PKCS #7, not PAdES; ML-DSA (post-quantum) with the JDK alone | Pro, commercial |
| Long-term signatures, PAdES B-LT and B-LTA | by copying its example code (AddValidationInformation), not in the library | sign module | no | Pro, commercial |
| Password encryption, AES-256 | **✓** | **✓** | **✓** | **✓** |
| Certificate encryption | **✓** with Bouncy Castle | **✓** with Bouncy Castle | **✓** with Bouncy Castle; ML-KEM (post-quantum) | no |
| PDF 2.0 | a 2.0 header, setVersion | **✓** | a 2.0 header by default | no, PDF 1.7 |
| Object streams, for smaller files | **✓** by default | **✓** an option | **✓** an option | no |
| Redaction | no | pdfSweep add-on | no | no |
| OCR | no | pdfOCR add-on | no | no |
| XFA forms | reads the data | fills the data, forms module; flattens, pdfXFA, commercial | reads, fills the data | no |
| Electronic invoices: ZUGFeRD, Factur-X, XRechnung | by hand: PDF/A-3 with the XML attached | by hand, with the pdfa module | by hand, its Factur-X XMP schema built in | Pro, commercial |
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

**The fonts.** Every library reads the same files: the .otf files of both
fonts. The switch at the top of the web page, and pages of their own in the
PDF, also show every library on the .ttf files, from a second run of
everything. PDFBox cannot subset an .otf font, so on the .otf files it
embeds each font whole. The raw results of both runs are published, and of
a third, with each library on the files it does best with: PDFjet the .otf
files, the others the .ttf (SPEC.md says why).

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

Time per document, warm, ms (the letters: the batch of 1,000, s). In every
table lower is better, faster, less memory, smaller files, and the best of
the four Java libraries is in bold. The last three columns are PDFjet in
C#, Go and Swift, untagged as the rest, shown with them but not ranked
against them; PDFjet for Rust and PDFjet.wasm, which tag every PDF, are
compared with the other ports further down, all of them tagged.

<!-- table java-plex -->
| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift |
|---|---:|---:|---:|---:|---:|---:|---:|
| invoice, 1 page | 12.8 | 5.5 | 3.2 | **1.3** | 1.0 | 1.1 | 1.5 |
| statement, 12 pages | 16.4 | 72.2 | 19.2 | **3.4** | 3.0 | 2.9 | 6.2 |
| statement, PDFjet's Table | — | — | — | 4.1 | 4.7 | 4.2 | 10.1 \* |
| report, 18 pages | 160.8 | 25.9 | 6.8 | **5.2** | 7.3 \* | 6.8 | 11.8 |
| multilingual, 1 page | 10.8 | 2.7 | 1.7 | **0.9** | 0.7 | 0.8 \* | 1.4 |
| the 1,000 letters, PNG logo, s | 12.28 | 2.70 | 2.43 | **1.12** | 0.96 | 1.09 | 1.31 |
| the 1,000 letters, SVG logo, s | 11.05 | 2.60 | 1.49 | **0.64** | 0.57 \* | 0.70 | 1.13 |

\* The three rounds of this figure differ by more than 5%; the figure is their median.

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.
<!-- end java-plex -->

To draw the SVG logo the others need another module or library, and each
was given the one its users would choose:

<!-- table svg-needs -->
| Library | to draw SVG it needs |
|---|---|
| PDFBox \*\* | Apache Batik and pdfbox-graphics2d |
| iText | iText's svg module |
| OpenPDF | Apache Batik |
| PDFjet | nothing else |
<!-- end svg-needs -->

With Noto Sans, a large font, ms (the letters: the batch of 1,000, s):

<!-- table java-noto -->
| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift |
|---|---:|---:|---:|---:|---:|---:|---:|
| invoice | 35.2 | 11.3 \* | 7.0 | **1.6** | 1.4 \* | 1.4 \* | 2.9 |
| statement | 37.1 | 77.9 \* | 22.6 | **3.8** | 3.6 | 3.2 | 7.8 |
| statement, PDFjet's Table | — | — | — | 4.4 | 5.3 \* | 4.6 | 11.5 |
| report | 182.3 | 31.9 \* | 10.6 | **6.2** | 8.1 \* | 7.4 | 12.9 |
| multilingual | 31.9 | 7.7 | 5.5 | **1.2** | 1.2 \* | 1.2 \* | 2.1 |
| the 1,000 letters, SVG logo, s | 32.26 | 7.51 | 5.16 | **1.01** | 1.06 | 1.09 \* | 1.85 |

\* The three rounds of this figure differ by more than 5%; the figure is their median.

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.
<!-- end java-noto -->

The size of the PDFs, KB:

<!-- table sizes -->
| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift |
|---|---:|---:|---:|---:|---:|---:|---:|
| invoice | 177 | 39 | 29 | **17** | 17 | 18 | 18 |
| statement | 205 | 78 | 66 | **40** | 40 | 41 | 45 |
| statement, PDFjet's Table | — | — | — | 41 | 40 | 41 | 45 |
| report | 1,977 | 1,840 | 1,824 | **1,816** | 1,815 | 1,816 | 1,817 |
| multilingual | 173 | 39 | 30 | **19** | 19 | 19 | 20 |
| one letter | 174 | 33 | 22 | **12** | 12 | 12 | 12 |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.
<!-- end sizes -->

Memory allocated per document, MB. Each runtime counts it its own way:
Java and C# the bytes the timing thread allocates, Go every allocation of
the process (Go's TotalAlloc), Swift every malloc of the thread:

<!-- table memory -->
| Document | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift |
|---|---:|---:|---:|---:|---:|---:|---:|
| invoice | 2.6 | 4.0 | 2.5 | **1.2** | 1.3 | 0.9 | 3.9 |
| statement | 7.1 | 71.9 | 56.5 | **2.6** | 2.2 | 1.8 | 5.0 |
| statement, PDFjet's Table | — | — | — | 5.2 | 6.0 | 4.6 | 7.9 |
| report | 30.5 | 27.7 | 13.9 | **13.5** | 13.4 | 8.8 | 13.9 |
| multilingual | 2.6 | 2.0 | **0.9** | 1.3 | 1.3 | 0.8 | 2.6 |
| one letter | 2.7 | 2.8 | **0.9** | 1.2 | 1.2 | 0.9 | 2.5 |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.
<!-- end memory -->

The first PDF of a fresh process, each of the five documents, as a
serverless function or a newly started container pays it on a cold start,
or a desktop app on its first export, ms; then the peak memory of the whole process, mostly the JVM itself, MB:

<!-- table first-pdf -->
| | PDFBox \*\* | iText | OpenPDF | PDFjet Java | PDFjet C# | PDFjet Go | PDFjet Swift |
|---|---:|---:|---:|---:|---:|---:|---:|
| the invoice, ms | 206.4 | 259.5 | 223.2 | **52.3** | 59.5 | 3.5 | 3.2 |
| the statement, ms | 218.3 | 546.4 | 264.1 | **68.5** | 56.2 | 4.6 | 9.6 |
| the report, ms | 415.4 | 381.2 | 205.9 | **87.6** | 80.9 | 9.8 | 16.6 |
| the notice, ms | 171.8 | 211.4 | 145.0 | **40.5** | 48.1 | 2.4 | 5.2 |
| the first letter, ms | 337.1 | 366.2 | 461.0 | **42.8** | 63.3 | 2.2 | 2.7 |
| the invoice, the whole process, ms | 260 | 320 | 270 | **80** | 90 | under 10 | 10 |
| the invoice, peak memory, MB | 84 | 90 | 91 | **54** | 45 | 10 | 29 |
| the statement, peak memory, MB | 91 | 170 | 137 | **61** | 46 | 10 | 33 |
| the report, peak memory, MB | 123 | 154 | 102 | **75** | 55 | 15 | 35 |
| the notice, peak memory, MB | 81 | 86 | 75 | **54** | 44 | 9 | 29 |
| the first letter, peak memory, MB | 107 | 133 | 152 | **55** | 45 | 9 | 29 |

\*\* PDFBox has no table, text wrapping or page flow: its programs lay out the pages with the benchmark's own code (rows, word wrapping, page breaks, page numbers), which does not come with PDFBox.
<!-- end first-pdf -->

## PDFjet in C#, Go, Swift and Rust, and PDFjet.wasm

PDFjet is also written in C#, Go and Swift: the same classes and the same
public API in each, and the same documents laid out the same way, which an
automated check compares on every change. The columns after PDFjet Java in
the tables above are the same documents made by each of them, untagged, as
the four libraries make theirs.

PDFjet for Rust has an API of its own, and is compiled to WebAssembly as
PDFjet.wasm, the npm package @pdfjet/core. Neither makes an untagged PDF:
every PDF of theirs is tagged for screen readers (PDF/UA-1) and archival
(PDF/A-3a). So the five ports are compared with each other in a run of
their own, in which every port makes every PDF PDF/UA-1 and PDF/A-3a: a
structure tree for every heading, paragraph and table cell, the logo and
the photos described, the metadata and the color profile of PDF/A. Every
PDF of that run passes veraPDF as both. The figures below are of that run;
those above, of the libraries' untagged one. Two ports
were run again by themselves on 23 December 2026, on the same computer, the
day after the others: PDFjet.wasm, with @pdfjet/core 9.3.1, and Swift, in
the untagged run too, with PDFjet's main branch after 9.3.1, not yet
released, whose Swift port draws text and SVG faster and makes the same PDFs.

Time per document, warm, ms (the letters: the batch of 1,000, s), the best
of the six in bold:

<!-- table ports-plex -->
| Document | Java (OpenJDK 25) | C# (.NET) | Go | Swift | Rust | WebAssembly (Node) |
|---|---:|---:|---:|---:|---:|---:|
| invoice, 1 page | 1.5 | 1.2 \* | 1.2 \* | 2.0 | **1.1** | 1.5 |
| statement, 12 pages | 7.6 | 7.4 | 6.1 \* | 14.1 | **4.8** | 6.2 |
| statement, PDFjet's Table | 8.3 | 9.2 | 7.5 | 17.8 | **5.2** | 9.0 \* |
| report, 18 pages | 6.1 | 8.2 \* | 7.8 | 12.3 | **2.9** | 5.5 |
| multilingual, 1 page | 0.9 | 0.7 | 0.9 \* | 1.5 | **0.5** | 0.8 |
| the 1,000 letters, PNG logo, s | 1.20 | 1.01 | 1.13 | 1.41 | **0.69** | 1.10 |
| the 1,000 letters, SVG logo, s | 0.71 | 0.62 | 0.74 | 1.24 | **0.36** | 0.67 |

\* The three rounds of this figure differ by more than 5%; the figure is their median.
<!-- end ports-plex -->

The size of the PDFs, KB:

<!-- table ports-sizes -->
| Document | Java (OpenJDK 25) | C# (.NET) | Go | Swift | Rust | WebAssembly (Node) |
|---|---:|---:|---:|---:|---:|---:|
| invoice | 27 | **27** | 27 | 28 | 27 | 27 |
| statement | 126 | 123 | **123** | 137 | 133 | 133 |
| statement, PDFjet's Table | 115 | **113** | 114 | 128 | 124 | 125 |
| report | 1,836 | **1,835** | 1,836 | 1,838 | 1,837 | 1,837 |
| multilingual | **27** | 27 | 28 | 28 | 28 | 28 |
| one letter | **20** | 20 | 20 | 20 | 20 | 20 |
<!-- end ports-sizes -->

Memory allocated per document, MB, counted as above, and Rust every
allocation of the process; Node does not count the memory of WebAssembly,
so PDFjet.wasm has no figure:

<!-- table ports-memory -->
| Document | Java (OpenJDK 25) | C# (.NET) | Go | Swift | Rust | WebAssembly (Node) |
|---|---:|---:|---:|---:|---:|---:|
| invoice | 1.5 | 1.5 | **1.0** | 4.1 | 2.0 | — |
| statement | 6.8 | 7.3 | **4.8** | 8.1 | 6.3 | — |
| statement, PDFjet's Table | 9.1 | 11.1 | **6.6** | 10.9 | 9.9 | — |
| report | 14.2 | 14.3 | **9.2** | 14.4 | 11.9 | — |
| multilingual | 1.4 | 1.4 | **0.9** | 2.7 | 1.0 | — |
| one letter | 1.3 | 1.3 | 1.0 | 2.6 | **0.9** | — |
<!-- end ports-memory -->

The first PDF of a fresh process, ms, the whole process of the invoice,
and the peak memory of each process, MB:

<!-- table ports-first-pdf -->
| | Java (OpenJDK 25) | C# (.NET) | Go | Swift | Rust | WebAssembly (Node) |
|---|---:|---:|---:|---:|---:|---:|
| the invoice, ms | 57.2 | 62.9 | 3.8 | 3.7 | **1.7** | 38.9 |
| the statement, ms | 92.6 | 78.2 | 9.2 | 17.9 | **5.7** | 45.5 |
| the report, ms | 94.9 | 90.5 | 10.8 | 18.0 | **5.8** | 47.7 |
| the notice, ms | 42.4 | 50.2 | 2.6 | 5.4 | **0.9** | 33.8 |
| the first letter, ms | 46.2 | 66.4 | 2.3 | 2.8 | **0.8** | 38.3 |
| the invoice, the whole process, ms | 90 | 90 | **under 10** | 10 | **under 10** | 70 |
| the invoice, peak memory, MB | 55 | 45 | 10 | 29 | **7** | 76 |
| the statement, peak memory, MB | 66 | 55 | 12 | 34 | **7** | 84 |
| the report, peak memory, MB | 75 | 57 | 15 | 35 | **9** | 87 |
| the notice, peak memory, MB | 54 | 45 | 9 | 29 | **6** | 74 |
| the first letter, peak memory, MB | 55 | 45 | 9 | 29 | **6** | 77 |
<!-- end ports-first-pdf -->

The peak memory of a fresh process is the whole process: the runtime the
program runs in, and then its first PDF. Java's and PDFjet.wasm's are
mostly their runtimes: on this computer the JVM printing its version takes
39 MB, and Node running nothing 43 MB, of the 55 and 76 MB of their
invoices. Go, Rust and Swift are programs of their own, with a runtime of a
few MB or none.

Each port compresses its pages with the Deflate its language offers, but
for Swift: Swift offers none on Linux, so the Swift port has an encoder of
its own, which searches less than zlib. Its PDFs are larger because of that
encoder, not because of Swift. The Rust program draws with the crate's
TextFrame, Table, BigTable and images, as the other ports do. PDFjet.wasm
draws the same with @pdfjet/core/draw, the classes of TypeScript named and
set as Java's, so its pages are the Rust port's; its first PDF includes
loading the module.

## Reproduce it

Everything is in github.com/edragoev1/pdf-libs-benchmarks: SPEC.md, the text of
the notice, the logo and the photos, the program of each library and port,
the run and check scripts, and the raw results with their logs. java/run.sh
runs the four Java libraries (about 15 minutes) and java/check.sh checks
every PDF; run-all.sh runs everything, as for these results, and
TAGGED=1 run-all.sh the five ports tagged; dotnet/, go/, swift/, rust/ and
wasm/ run PDFjet's other versions the same way; make-tables.py makes every
table of this report from the results.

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

