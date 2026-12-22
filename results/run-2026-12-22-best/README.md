# The run of 22 December 2026: each library with the fonts it does best with

PDFjet 9.2.9 from its main branch, four commits after the tag (f085aff45:
object streams for tagged PDFs, a Markdown fix), in Java, C#, Go and Swift,
read the .otf files of IBM Plex Sans 3.005 and Noto Sans 2.015; PDFBox
3.0.8, iText 9.8.1 and OpenPDF 4.0.1 read the .ttf files (SPEC.md says
why). Beside them PDFjet for Rust (pdfjet-rust main, 8f1a96d, 1.0.13 before
its release), whose tagged PDFs now pack their structure elements in object
streams, and PDFjet.wasm (@pdfjet/core 1.0.11 of npm, which does not yet).
run-all.sh, 12:31 to 13:01, every step passed (overnight.log); nothing else
ran, the browsers closed.

The same files are in each port's results folder, which make-tables.py
reads: the report and pdfjet.com/benchmarks are made from this run.
