# The run of 22 December 2026: each library with the fonts it does best with

PDFjet 9.2.9 from its main branch, four commits after the tag (f085aff45:
object streams for tagged PDFs, a Markdown fix), in Java, C#, Go and Swift,
read the .otf files of IBM Plex Sans 3.005 and Noto Sans 2.015; PDFBox
3.0.8, iText 9.8.1 and OpenPDF 4.0.1 read the .ttf files (SPEC.md says
why). Beside them PDFjet for Rust (pdfjet-rust main, 8f1a96d, 1.0.13 before
its release), whose tagged PDFs now pack their structure elements in object
streams, and PDFjet.wasm (@pdfjet/core 1.0.11 of npm, which does not yet;
see below).
run-all.sh, 12:31 to 13:01, every step passed (overnight.log); nothing else
ran, the browsers closed.

PDFjet.wasm run again the same day, alone, with @pdfjet/core 1.0.13 of npm,
which packs the structure tree as PDFjet for Rust does: wasm/ holds that run
(15:57 to 15:59, every PDF passed ports-check.sh). Its statement went from
415 to 137 KB, and from 4.9 to 6.2 ms.

The Java programs run again the same day, alone, with iText 9.8.2 of 17
December in place of 9.8.1 (16:19 to 16:33, java/check.sh passed): java/
holds that run. iText's PDFs are the same size; its times within a few
percent of 9.8.1's.

The report and pdfjet.com/benchmarks were made from this run until the
evening of 22 December; since then from run-2026-12-22-all-otf, every
library on the .otf files (for a few hours all-ttf), with this run's raw results published beside it.
