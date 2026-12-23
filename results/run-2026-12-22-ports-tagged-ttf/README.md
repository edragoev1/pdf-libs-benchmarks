# The run of 22 December 2026, PDFjet's five ports tagged, on the .ttf files

PDFjet's ports alone, PDFjet main at 969bf2c1e (9.2.9 and the commits after
it), every PDF of every port PDF/UA-1 and PDF/A-3a (TAGGED=1 FONTS=ttf ./run-all.sh), 20:31 to 20:51,
on the same quiet machine. PDFjet Java ran without the other three Java
libraries; then C#, Go, Swift, Rust and WebAssembly. Every step passed
(overnight.log), the ports check with every PDF passing veraPDF as PDF/A-3a
and as PDF/UA-1.

The ports are compared with each other tagged, as PDFjet for Rust and
PDFjet.wasm make every PDF; the libraries untagged (SPEC.md).
report/make-report.sh reads this run as PORTS_TTF, beside ALL_TTF.

WebAssembly was run again on 23 December, 14:03 to 14:06, alone on the same
machine, with @pdfjet/core 9.3.1 from npm and its program drawing with
@pdfjet/core/draw (wasm/); the ports check passed. It replaces the run of
1.0.13, whose program was a document of JSON. overnight.log is of the 22nd.

Swift was run again on 23 December, 14:49 to 14:52, alone on the same machine,
with PDFjet main at d0edeabad (9.3.1 and the commits after it), where the
Swift port draws text and SVG faster (swift/); the ports check passed. It
replaces the run of the 22nd, which overnight.log is of.
