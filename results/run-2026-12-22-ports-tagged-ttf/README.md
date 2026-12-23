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
