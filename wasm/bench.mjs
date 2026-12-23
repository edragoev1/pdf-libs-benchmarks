// The fair test, PDFjet.wasm: the documents of ../SPEC.md as the JSON of
// @pdfjet/core (PDFjet for Rust compiled to WebAssembly), in Node.
//
//   node bench.mjs <plex|noto> <warm|first> <warm-ups> <runs> [min-warm-seconds] [tasks]
//
// Its API is a document of JSON, laid out by the engine: headings,
// paragraphs, tables, images, columns and a footer, not points on a page, so
// the layout is the engine's own, near the SPEC's. Every PDF it makes is
// tagged for PDF/UA-1 and is PDF/A-3a, as the other ports' are in their
// tagged run (TAGGED=1 ../run-all.sh). No
// figure of the memory allocated (WebAssembly's memory is not counted by
// Node), as for Swift.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { pdf } from "@pdfjet/core";

const LABEL = "pdfjet-wasm";
const [family, mode] = [process.argv[2], process.argv[3]];
const warm = Number(process.argv[4]);
const runs = Number(process.argv[5]);
const minWarmSeconds = process.argv[6] !== undefined ? Number(process.argv[6]) : 3;
const only = (process.argv[7] ?? "invoice,statement,report,letters,svgletters,multilingual").split(",");

// The bytes of the fonts and the images, and the notice's text, read once
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const ext = process.env.FONTS === "ttf" ? ".ttf" : ".otf";
const [regularPath, boldPath] = family === "plex"
    ? ["fonts/IBMPlexSans/IBMPlexSans-Regular", "fonts/IBMPlexSans/IBMPlexSans-SemiBold"]
    : ["fonts/NotoSans/NotoSans-Regular", "fonts/NotoSans/NotoSans-Bold"];
const fonts = { text: { regular: read(regularPath + ext), bold: read(boldPath + ext) } };
const logo = read("images/pdfjet-logo.png");
const svgLogo = read("images/pdfjet-logo.svg");
const photos = [1, 2, 3, 4].map((i) => read(`images/photo-${i}.jpg`));
const languages = read("multilingual.txt").toString("utf8").split("\n").filter((l) => l !== "")
    .map((l) => [l.slice(0, l.indexOf("|")), l.slice(l.indexOf("|") + 1)]);

// The geometry of the SPEC, in points
const M = 50, LOGO_W = 112, PHOTO_MAX_H = 400, TEXT_W = 612 - 2 * M;
const PARAGRAPH_GAP = 6;

// Every document: Letter, margins of 50, the font of the run, 10 pt text of
// 1.3 times its size, 6 pt after a paragraph, 16 pt SemiBold headings,
// 9 pt tables with a gray header and black lines
const styles = {
    body: { font: "text", size: 10, lineHeight: 1.3, spaceAfter: PARAGRAPH_GAP },
    heading1: { font: "text", size: 16, spaceAfter: PARAGRAPH_GAP },
    heading2: { font: "text", size: 16, spaceAfter: 4 },
    table: { font: "text", size: 9, headerBackground: "#e6e6e6", lines: "#000000" },
    footer: { font: "text", size: 8 },
};

function doc(title, content, footer, more = {}) {
    return {
        title, language: "en", page: { size: "Letter", margins: [M, M, M, M] }, styles,
        footer: footer ? [{ paragraph: footer, align: "center", size: 8 }] : [],
        content, ...more,
    };
}

function money(amount) {
    const cents = Math.round(amount * 100);
    const sign = cents < 0 ? "-" : "";
    const abs = Math.abs(cents);
    const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${sign}${whole}.${String(abs % 100).padStart(2, "0")}`;
}

function invoice() {
    const rows = [];
    let subtotal = 0;
    for (let i = 1; i <= 15; i++) {
        const unit = 10.0 + i * 2.5;
        subtotal += i * unit;
        rows.push([`Service item ${i}: consulting and support`, String(i), money(unit), money(i * unit)]);
    }
    const tax = Math.round(subtotal * 13) / 100;
    const document = doc("Invoice INV-2026-0042", [
        { columns: [
            { width: LOGO_W + 12, content: [{ image: "logo", alt: "PDFjet", width: LOGO_W }] },
            { width: TEXT_W - LOGO_W - 12, content: [{ heading: "Invoice INV-2026-0042", level: 1 }] },
        ] },
        { columns: [
            { width: 280, content: [{ paragraph: "From: PDFjet Software\n123 Main Street\nMarkham ON L3R 0A1\nCanada" }] },
            { width: TEXT_W - 280,
              content: [{ paragraph: "Bill to: Example Corp.\n456 Market Street\nSpringfield IL 62701\nUSA" }] },
        ] },
        { table: {
            columns: [{ width: 260 }, { width: 50, align: "right" }, { width: 100, align: "right" },
                { width: 102, align: "right" }],
            header: ["Item", "Qty", "Unit price", "Amount"], rows,
        } },
        { paragraph: `Subtotal ${money(subtotal)}\nTax (13%) ${money(tax)}`, align: "right" },
        { paragraph: `Total ${money(subtotal + tax)}`, align: "right", bold: true },
    ], "Thank you for your business. Payment due in 30 days.");
    return pdf(document, { fonts, images: { logo } });
}

function statement() {
    const rows = [];
    let balance = 1_000_000; // in cents
    for (let i = 1; i <= 600; i++) {
        const debit = i % 3 === 0 ? i * 125 : 0;
        const credit = i % 5 === 0 ? i * 310 : 0;
        balance += credit - debit;
        const date = new Date(Date.UTC(2026, 0, 1 + Math.floor(i / 2))).toISOString().slice(0, 10);
        rows.push([date, `Transaction ${i}: payment to supplier number ${(i * 7919) % 1000}`,
            debit ? money(debit / 100) : "", credit ? money(credit / 100) : "", money(balance / 100)]);
    }
    const document = doc("Account statement", [
        { heading: "Account statement", level: 1 },
        { paragraph: "Account 0042-1234, 1 January to 30 December 2026" },
        { table: {
            large: true,
            columns: [{ width: 80 }, { width: 252 }, { width: 60 }, { width: 60 }, { width: 60 }],
            header: ["Date", "Description", "Debit", "Credit", "Balance"], rows,
        } },
    ], "Page {page} of {pages}");
    return pdf(document, { fonts });
}

function report() {
    const content = [{ heading: "Annual report 2026", level: 1 }];
    const images = {};
    for (let s = 1; s <= 4; s++) {
        content.push({ heading: `Section ${s}: Results of the year`, level: 2 });
        for (let p = 1; p <= 30; p++) {
            const sentences = [];
            for (let k = 1; k <= 6; k++) {
                sentences.push(`Sentence ${k} of paragraph ${p} in section ${s} describes the results, `
                    + "the costs and the plans of the year in plain words.");
            }
            content.push({ paragraph: sentences.join(" ") });
        }
        // As wide as the text, but no taller than 400 points: the photos
        // are 1870 by 2420 pixels, so 400 points tall
        const width = Math.min(TEXT_W, PHOTO_MAX_H * 1870 / 2420);
        images[`photo${s}`] = photos[s - 1];
        content.push({ image: `photo${s}`, alt: "A map", width });
        content.push({ paragraph: `Figure ${s}: map`, size: 9 });
    }
    return pdf(doc("Annual report 2026", content, "Page {page}"), { fonts, images });
}

function letter(n, svg) {
    const paragraph = Array(5)
        .fill(`We are writing to tell you about the changes to your account ${n} that take effect next month.`)
        .join(" ");
    const document = doc(`Letter ${n}`, [
        { image: "logo", alt: "PDFjet", width: LOGO_W },
        { heading: `Dear customer ${n},`, level: 1 },
        { paragraph }, { paragraph }, { paragraph },
        { paragraph: "PDFjet Software" },
    ]);
    return pdf(document, { fonts, images: { logo: svg ? svgLogo : logo } });
}

function multilingual() {
    const content = [{ heading: "A notice in eight languages", level: 1 }];
    for (const [name, text] of languages) {
        content.push({ paragraph: name, bold: true, size: 13 });
        content.push({ paragraph: text });
    }
    return pdf(doc("A notice in eight languages", content), { fonts });
}

async function batch(svg) {
    let last;
    for (let n = 1; n <= 1000; n++) {
        last = await letter(n, svg);
    }
    return last;
}

const outDir = new URL(`out-${family}/`, import.meta.url);
mkdirSync(outDir, { recursive: true });

if (mode === "first") {
    // The first document of a fresh process, the module's loading included:
    // the invoice unless another is named, and one letter for the letters
    const name = process.argv[7] ?? "invoice";
    const makers = { invoice, statement, report, multilingual, svgletters: () => letter(1, true) };
    const t0 = performance.now();
    const bytes = await makers[name]();
    console.log(`${LABEL} ${family} first ${name} median-ms ${(performance.now() - t0).toFixed(2)} bytes ${bytes.length}`);
    process.exit(0);
}

const tasks = [
    ["invoice", invoice, 1],
    ["statement", statement, 1],
    ["report", report, 1],
    ["letters", () => batch(false), 1000],
    ["multilingual", multilingual, 1],
    ["svgletters", () => batch(true), 1000],
];
for (const [name, run, docs] of tasks) {
    if (!only.includes(name)) {
        continue;
    }
    // Letters: timed as the whole batch, 2 warm-up batches, 5 timed runs
    const [w, r, minSeconds] = docs > 1 ? [Math.min(warm, 2), Math.min(runs, 5), 0] : [warm, runs, minWarmSeconds];
    const start = performance.now();
    for (let i = 0; i < w || (performance.now() - start) / 1000 < minSeconds; i++) {
        await run();
    }
    const times = [];
    let bytes;
    for (let i = 0; i < r; i++) {
        const t0 = performance.now();
        bytes = await run();
        times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    writeFileSync(new URL(`${LABEL}-${name}.pdf`, outDir), bytes);
    console.log(`${LABEL} ${family} ${name} median-ms ${times[r >> 1].toFixed(2)} min-ms ${times[0].toFixed(2)} `
        + `max-ms ${times[r - 1].toFixed(2)} bytes ${bytes.length}`);
}
