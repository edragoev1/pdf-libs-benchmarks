# The run of 13 December 2026: each library with the fonts it does best with

PDFjet 9.2.7 at its tag (2ce87fc3b), in Java, C#, Go and Swift, read the
.otf files of IBM Plex Sans 3.005 and Noto Sans 2.015; PDFBox 3.0.8, iText
9.8.1 and OpenPDF 4.0.1 read the .ttf files (SPEC.md says why). Beside them
PDFjet for Rust (pdfjet-rust main, 16a35b3, after 1.0.9) and PDFjet.wasm
(@pdfjet/core 1.0.9 of npm). run-all.sh, 08:44 to 09:12, right after a
reboot, every step passed (overnight.log); nothing else ran.

OpenPDF ran without the setGlyphSubstitutionEnabled(false) added after it;
its PDFs are the same with it, but for the subset tags (SPEC.md).

The same files are in each port's results folder, which make-tables.py
reads: the report and pdfjet.com/benchmarks are made from this run.

PDFjet.wasm run again on 14 December 2026, alone, with @pdfjet/core 1.0.11
(kerning off by default, the faster layout and compression): wasm/ holds that
run, FONTS unset; the browsers were open but idle. Every other folder is the
run of 13 December.
