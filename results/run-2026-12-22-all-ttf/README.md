# The run of 22 December 2026, every library on the .ttf files

The same as run-2026-12-22-best, PDFjet 9.2.9 main at f085aff45, but every
library, PDFjet's versions too, reading the .ttf files (FONTS=ttf
./run-all.sh), right after the .otf run on the same quiet machine, 13:49 to
14:16. Every step passed (overnight.log). The report's switch shows "All .ttf" from this
run (report/make-report.sh's ALL_TTF), every library's figures from it;
for a few hours on 22 December it was the main run.

PDFjet.wasm run again the same day, alone, with @pdfjet/core 1.0.13 of npm
(16:01 to 16:03, every PDF passed ports-check.sh): wasm/ holds that run.

The Java programs run again the same day, alone, with iText 9.8.2 (17:09 to 17:23,
java/check.sh passed): java/ holds that run.

Swift was run again on 23 December, 14:43 to 14:45, alone on the same machine,
with PDFjet main at d0edeabad (9.3.1 and the commits after it), where the
Swift port draws text and SVG faster (swift/); the ports check passed. It
replaces the run of the 22nd, which overnight.log is of.
