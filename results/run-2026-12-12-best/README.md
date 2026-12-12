# The run of 12 December 2026: each library with the fonts it does best with

PDFjet's main at 53877f752 (9.2.6: the grid's empty line takes a larger
paragraph's extra, and setParagraphGap is back), in Java, C#, Go and Swift,
read the .otf files of IBM Plex Sans 3.005 and Noto Sans 2.015; PDFBox
3.0.8, iText 9.8.0 and OpenPDF 3.0.5 read the .ttf files (SPEC.md says
why). Beside them for the first time PDFjet for Rust (pdfjet-rust 3cffbf5,
1.0.9 with the same fix) and PDFjet.wasm (@pdfjet/core 1.0.9 of npm, in
Node 24). run-all.sh, 16:19 to 16:46, every step passed (overnight.log).
The machine was not rebooted first; nothing else ran.

The same files are in each port's results folder, which make-tables.py
reads: the report and pdfjet.com/benchmarks are made from this run.
