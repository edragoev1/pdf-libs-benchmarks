#!/bin/bash
# The fair test of 25 October 2026 (Java): PDFjet, iText Core, OpenPDF and
# Apache PDFBox making the documents of ../SPEC.md. See ../../fair-test-plan-2026-10-25.md.
#
#   ./run.sh                 build, then the whole run (30 to 40 minutes)
#   BUILD_ONLY=1 ./run.sh    build only
#   QUICK=1 ./run.sh         build, then one warm-up and one run of each, plex only
#
# Each library runs in its own fresh JVM, in a random order, three rounds,
# for IBM Plex Sans (all tasks) and Noto Sans (invoice and report); then the
# first document of 5 fresh JVMs per library. Needs a JDK (21 or later for
# OpenPDF 3), curl, GNU time, and ~/Projects/pdfjet. Nothing else should run.
set -eo pipefail
cd "$(dirname "$0")"
PDFJET=${PDFJET:-$HOME/Projects/pdfjet}
export PDFJET
LIBS="PDFjetFair ITextFair OpenPDFFair PDFBoxFair"
# TAGGED=1: PDFjet alone, every PDF PDF/UA-1 and PDF/A-3a, for the five ports
# of PDFjet compared with each other; the libraries are compared untagged
# (SPEC.md)
if [ "$TAGGED" = 1 ]; then LIBS="PDFjetFair"; fi

# The libraries, at their latest releases on Maven Central (22 December 2026),
# and for the letters with an SVG logo the modules they need to draw SVG, at
# their latest releases (26 October 2026): iText's svg module, Apache Batik,
# and for PDFBox the pdfbox-graphics2d bridge.
IT=9.8.2
OP=4.0.1
BOX=3.0.8
mkdir -p lib
M=https://repo1.maven.org/maven2
for j in com/itextpdf/kernel/$IT/kernel-$IT.jar \
         com/itextpdf/layout/$IT/layout-$IT.jar \
         com/itextpdf/io/$IT/io-$IT.jar \
         com/itextpdf/commons/$IT/commons-$IT.jar \
         com/itextpdf/bouncy-castle-connector/$IT/bouncy-castle-connector-$IT.jar \
         com/fasterxml/jackson/core/jackson-databind/2.23.1/jackson-databind-2.23.1.jar \
         com/fasterxml/jackson/core/jackson-core/2.23.1/jackson-core-2.23.1.jar \
         com/fasterxml/jackson/core/jackson-annotations/2.23/jackson-annotations-2.23.jar \
         org/slf4j/slf4j-api/2.0.17/slf4j-api-2.0.17.jar \
         org/slf4j/slf4j-nop/2.0.17/slf4j-nop-2.0.17.jar \
         com/github/librepdf/openpdf/$OP/openpdf-$OP.jar \
         org/apache/pdfbox/pdfbox/$BOX/pdfbox-$BOX.jar \
         org/apache/pdfbox/fontbox/$BOX/fontbox-$BOX.jar \
         org/apache/pdfbox/pdfbox-io/$BOX/pdfbox-io-$BOX.jar \
         commons-logging/commons-logging/1.4.0/commons-logging-1.4.0.jar \
         com/itextpdf/svg/$IT/svg-$IT.jar \
         com/itextpdf/styled-xml-parser/$IT/styled-xml-parser-$IT.jar \
         org/apache/xmlgraphics/batik-all/1.20/batik-all-1.20.jar \
         org/apache/xmlgraphics/xmlgraphics-commons/2.12/xmlgraphics-commons-2.12.jar \
         de/rototor/pdfbox/graphics2d/3.0.5/graphics2d-3.0.5.jar \
         xml-apis/xml-apis-ext/1.3.04/xml-apis-ext-1.3.04.jar; do
    [ -f "lib/$(basename $j)" ] || curl -sfL -o "lib/$(basename $j)" "$M/$j"
done

# PDFjet from its source, as it is now.
rm -rf classes pdfjet-classes
mkdir -p classes pdfjet-classes results render out-plex out-noto
(cd "$PDFJET" && javac -O -encoding utf-8 -nowarn $(find com/pdfjet -name '*.java') \
    -d "$OLDPWD/pdfjet-classes")
(cd "$PDFJET" && git log --oneline -1 | cat) > results/pdfjet-commit.txt
(cd "$PDFJET" && git describe --tags --match 'v*' --always) > results/pdfjet-version.txt
javac -nowarn -encoding utf-8 -cp "pdfjet-classes:lib/*" -d classes src/*.java
CP="classes:pdfjet-classes:lib/*"
# A run of the first documents alone adds to the environment of the rounds.
ENVFILE=results/environment.txt
if [ -n "$FIRST_ONLY" ]; then
    ENVFILE=/dev/null
    echo "The first documents alone, run again:" >> results/environment.txt
fi
{
    java -version 2>&1 | sed -n 1p
    echo "PDFjet $(cat results/pdfjet-version.txt), $(cat results/pdfjet-commit.txt)"
    echo "iText $IT, OpenPDF $OP, PDFBox $BOX"
    echo "fonts: ${FONTS:+every library .$FONTS}$([ -z "$FONTS" ] && echo "PDFjet .otf, the others .ttf")"
    echo "tagged: $([ "$TAGGED" = 1 ] && echo "PDF/UA-1 and PDF/A-3a, PDFjet alone" || echo "no")"
    echo "cpus $(nproc), $(grep -m1 'model name' /proc/cpuinfo | sed 's/.*: //')"
} > $ENVFILE
[ -n "$BUILD_ONLY" ] && { echo "Built."; exit 0; }

# statement-table is PDFjet's statement with Table, beside the one with
# BigTable; the other libraries have one statement, and skip it.
tasks() { [ "$1" = noto ] && echo invoice,statement,statement-table,report,svgletters,multilingual || echo invoice,statement,statement-table,report,letters,svgletters,multilingual; }

if [ -n "$QUICK" ]; then
    for cls in $LIBS; do
        java -cp "$CP" $cls plex "$(tasks plex)" out-plex 1 1 0
    done
    exit 0
fi

date -Iseconds >> results/environment.txt
# FIRST_ONLY=1 runs the first documents alone, keeping the runs of the rounds.
if [ -z "$FIRST_ONLY" ]; then
: > results/runs.txt
: > results/memory.txt
for font in plex noto; do
    for round in 1 2 3; do
        for cls in $(echo $LIBS | tr ' ' '\n' | shuf); do
            echo "round $round $font $cls" >&2
            /usr/bin/time -f "$round $font $cls max-rss-kb %M wall-s %e" -a -o results/memory.txt \
                java -cp "$CP" $cls $font "$(tasks $font)" out-$font 20 15 3 2>&1 \
                | sed "s/^/$round /" >> results/runs.txt
        done
    done
done

fi

# The first document of a fresh process, each of the five, 5 processes per
# library and document, in a random order; the peak memory and the wall time
# of each whole process too.
FIRSTS="invoice statement report multilingual svgletters"
: > results/first.txt
for job in $(for i in 1 2 3 4 5; do for c in $LIBS; do for d in $FIRSTS; do echo $i:$c:$d; done; done; done | shuf); do
    i=${job%%:*}; rest=${job#*:}; cls=${rest%%:*}; doc=${rest#*:}
    /usr/bin/time -f "$i $cls $doc first-process-wall-s %e max-rss-kb %M" -a -o results/first.txt \
        java -cp "$CP" $cls first plex $doc 2>&1 | sed "s/^/$i /" >> results/first.txt
done
date -Iseconds >> results/environment.txt
echo "Results in results/runs.txt, results/memory.txt and results/first.txt; the PDFs in out-*/"
