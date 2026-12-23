# The run of 22 December 2026, every library on the .otf files

The same as run-2026-12-22-best, PDFjet 9.2.9 main at f085aff45, but every
library, PDFjet's versions too, reading the .otf files (FONTS=otf
./run-all.sh), right after it on the same quiet machine, 13:01 to 13:49.
Every step passed (overnight.log). Since the night of 22 December this is the
main run: report/make-report.sh reads it as ALL_OTF, and the report and
pdfjet.com/benchmarks show it first, "All .otf", with "All .ttf" from
run-2026-12-22-all-ttf (ALL_TTF).

PDFjet.wasm run again the same day, alone, with @pdfjet/core 1.0.13 of npm
(15:59 to 16:01, every PDF passed ports-check.sh): wasm/ holds that run.

The Java programs run again the same day, alone, with iText 9.8.2 (16:34 to 17:09,
java/check.sh passed): java/ holds that run.

Swift was run again on 23 December, 14:39 to 14:42, alone on the same machine,
with PDFjet main at d0edeabad (9.3.1 and the commits after it), where the
Swift port draws text and SVG faster (swift/); the ports check passed. It
replaces the run of the 22nd, which overnight.log is of.
