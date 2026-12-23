#!/bin/bash
# The whole benchmark, after a fresh reboot, with PDFjet at its release tag
# (git describe says v9.1.7, and the results say so): Java (the four
# libraries), then PDFjet's C#, Go, Swift, Rust and WebAssembly (PDFjet.wasm in
# Node), one after the other, each as its
# own run.sh does it, then the checks of every PDF. The computer is kept from
# sleeping while it runs; everything goes to results/overnight-<date>.log.
#
#   ./run-all.sh              every library on the .otf files (PDFBox embeds
#                             them whole: it cannot subset an .otf), as
#                             FONTS=otf ./run-all.sh
#   FONTS=ttf ./run-all.sh    every library on the .ttf files
#   FONTS= ./run-all.sh       each library on the font files it does best with:
#                             PDFjet the .otf, the others the .ttf (SPEC.md)
#   TAGGED=1 ./run-all.sh     the five ports of PDFjet alone, every PDF
#                             PDF/UA-1 and PDF/A-3a, as they are compared with
#                             each other: PDFjet Java without the other three
#                             libraries, then C#, Go, Swift, Rust and
#                             WebAssembly. The libraries are compared untagged,
#                             in a run without it (SPEC.md)
#
# Each port's results folder holds the last run, of whichever fonts: keep it
# as results/run-*, which report/make-report.sh reads (ALL_TTF, ALL_OTF).
#
# Start it from a terminal with nothing else open (each run.sh: "Nothing else
# should run"), and leave the computer alone. About an hour and a half.
#
# The CPU runs in the performance power profile for the whole run, held with
# powerprofilesctl launch, which gives the profile back when the run ends,
# failed or not: in "balanced" the clock moves with the load, which adds noise
# and could favor whichever library runs when the CPU has sped up (the owner,
# 5 November 2026). The machine's settings are written at the top of the log,
# for the report.
cd "$(dirname "$0")" || exit 1
# .otf unless FONTS is set; set and empty, each library on its best files
export FONTS=${FONTS-otf}
export TAGGED=${TAGGED-}
mkdir -p results
log="results/overnight-$(date +%Y-%m-%d).log"
exec > >(tee -a "$log") 2>&1
step() {
    echo
    echo "== $(date '+%H:%M:%S') $1"
}
run() {
    local name=$1
    shift
    step "$name"
    if ! "$@"; then
        echo "!! $name failed"
        status=1
    fi
}
step "start, PDFjet $(git -C "${PDFJET:-$HOME/Projects/pdfjet}" describe --tags --match 'v*' --always), $(git -C "${PDFJET:-$HOME/Projects/pdfjet}" log --oneline -1 | cat)"
uptime
# The machine, as a reader of the report would ask about it
echo "CPU: $(lscpu | sed -n 's/^Model name: *//p'), $(nproc) threads"
echo "Kernel: $(uname -r)"
echo "Memory: $(free -g | awk '/^Mem:/ {print $2}') GB; the JVMs run with their default heap, the same for all four"
echo "Java: $(java -version 2>&1 | head -1)"
if [ -n "$FONTS" ]; then
    echo "Fonts: every library reads the .$FONTS files"
else
    echo "Fonts: PDFjet reads the .otf files, the others the .ttf (FONTS=otf or FONTS=ttf for one format for all)"
fi
if [ "$TAGGED" = 1 ]; then
    echo "Tagged: every PDF PDF/UA-1 and PDF/A-3a, the five ports of PDFjet alone"
else
    echo "Tagged: no, but Rust and WebAssembly, which always tag (PDF/UA-1 and PDF/A-3a)"
fi
echo "PDFjet for Rust: $(git -C ../pdfjet-rust describe --tags --always --dirty), $(git -C ../pdfjet-rust log --oneline -1 | cat)"
echo "PDFjet.wasm: @pdfjet/core $(sed -n 's/.*"@pdfjet\/core": "\(.*\)".*/\1/p' wasm/package.json), Node $(node --version)"
echo "Libraries: $(ls java/lib | grep -E '^(pdfbox|kernel|layout|openpdf)-[0-9]' | tr '\n' ' ')"
exec_inhibited() {
    status=0
    run "java" bash -c 'cd java && ./run.sh'
    # The check of the four libraries' PDFs, which a tagged run has not
    if [ "$TAGGED" != 1 ]; then
        run "java check" bash -c 'cd java && ./check.sh'
    fi
    run "dotnet" bash -c 'cd dotnet && ./run.sh'
    run "go" bash -c 'cd go && ./run.sh'
    run "swift" bash -c 'cd swift && ./run.sh'
    run "rust" bash -c 'cd rust && ./run.sh'
    run "wasm" bash -c 'cd wasm && ./run.sh'
    if [ "$TAGGED" = 1 ]; then
        run "ports check" ./ports-check.sh java dotnet go swift rust wasm
    else
        run "ports check" ./ports-check.sh
    fi
    return $status
}
export -f run step exec_inhibited
# Inside the performance profile: the settings it ran with, then the work
exec_performance() {
    echo "Power profile: $(powerprofilesctl get); governor: $(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null); boost: $(cat /sys/devices/system/cpu/cpufreq/boost 2>/dev/null)"
    exec_inhibited
}
export -f exec_performance
powerprofilesctl launch --profile performance --reason "pdf-libs-benchmarks: the benchmark is running" -- \
    systemd-inhibit --what=idle:sleep:handle-lid-switch --who=pdf-libs-benchmarks \
    --why="The benchmark is running" bash -c 'exec_performance'
status=$?
step "done ($( [ $status = 0 ] && echo "every step passed" || echo "a step FAILED: see above"))"
exit $status
