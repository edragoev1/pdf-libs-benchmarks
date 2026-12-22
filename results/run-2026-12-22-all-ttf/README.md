# The run of 22 December 2026, every library on the .ttf files

The same as run-2026-12-22-best, PDFjet 9.2.9 main at f085aff45, but every
library, PDFjet's versions too, reading the .ttf files (FONTS=ttf
./run-all.sh), right after the .otf run on the same quiet machine, 13:49 to
14:16. Every step passed (overnight.log). Since the evening of 22 December this is the
main run: the same files are in each port's results folder, which
make-tables.py reads, and the report and pdfjet.com/benchmarks show it
first, "All .ttf", with "All .otf" from run-2026-12-22-all-otf.

PDFjet.wasm run again the same day, alone, with @pdfjet/core 1.0.13 of npm
(16:01 to 16:03, every PDF passed ports-check.sh): wasm/ holds that run.

The Java programs run again the same day, alone, with iText 9.8.2 (17:09 to 17:23,
java/check.sh passed): java/ holds that run.
