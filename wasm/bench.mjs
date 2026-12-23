// The fair test, PDFjet.wasm: the documents of ../SPEC.md through
// @pdfjet/core/draw (PDFjet for Rust compiled to WebAssembly), in Node, as
// ../rust/src/main.rs makes them with the crate: TextLine, TextFrame, Table,
// BigTable, Image and SVGImage, the classes named and set as Java's.
//
//   node bench.mjs <plex|noto> <warm|first> <warm-ups> <runs> [min-warm-seconds] [tasks]
//
// Every PDF it makes is tagged for PDF/UA-1 and is PDF/A-3a, as the other
// ports' are in their tagged run (TAGGED=1 ../run-all.sh). No figure of the
// memory allocated (WebAssembly's memory is not counted by Node), as for
// Swift.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import {
    PDF, Font, Page, TextLine, Paragraph, TextFrame, Image, SVGImage, Table, Cell, BigTable, Border, Alignment,
    StructElem, Compliance,
} from "@pdfjet/core/draw";

const LABEL = "pdfjet-wasm";
const [family, mode] = [process.argv[2], process.argv[3]];
const warm = Number(process.argv[4]);
const runs = Number(process.argv[5]);
const minWarmSeconds = process.argv[6] !== undefined ? Number(process.argv[6]) : 3;
const only = (process.argv[7] ?? "invoice,statement,statement-table,report,letters,svgletters,multilingual")
    .split(",");

// The bytes of the fonts and the images, and the notice's text, read once
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
// .otf, which PDFjet does best with; FONTS=ttf for the .ttf files
const ext = process.env.FONTS === "ttf" ? ".ttf" : ".otf";
const [regularPath, boldPath] = family === "plex"
    ? ["fonts/IBMPlexSans/IBMPlexSans-Regular", "fonts/IBMPlexSans/IBMPlexSans-SemiBold"]
    : ["fonts/NotoSans/NotoSans-Regular", "fonts/NotoSans/NotoSans-Bold"];
const regularBytes = read(regularPath + ext);
const boldBytes = read(boldPath + ext);
const logoBytes = read("images/pdfjet-logo.png");
const svgLogo = read("images/pdfjet-logo.svg").toString("utf8");
const photoBytes = [1, 2, 3, 4].map((i) => read(`images/photo-${i}.jpg`));
const languages = read("multilingual.txt").toString("utf8").split("\n").filter((l) => l !== "")
    .map((l) => [l.slice(0, l.indexOf("|")), l.slice(l.indexOf("|") + 1)]);

// The geometry, in points, y from the top of the page, as in Common.java
const W = 612, H = 792, M = 50, TEXT_W = W - 2 * M;
const BODY = 10, LEADING = 13, HEADING = 16, TABLE_SIZE = 9, FOOTER_SIZE = 8;
const INVOICE_PAD = 3, STATEMENT_PAD = 0.75, SIDE_PAD = 3, RULE = 0.5;
const FOOTER_BASELINE = H - 30, INVOICE_FOOTER_BASELINE = 742;
const LOGO_W = 112, PHOTO_MAX_H = 400, BILL_TO_X = 330;
const NOTICE_TITLE = "A notice in eight languages", NAME_SIZE = 13, PARAGRAPH_GAP = 6;
const LIMIT = H - M;

const FROM = ["From: PDFjet Software", "123 Main Street", "Markham ON L3R 0A1", "Canada"];
const BILL_TO = ["Bill to: Example Corp.", "456 Market Street", "Springfield IL 62701", "USA"];
const INVOICE_HEADER = ["Item", "Qty", "Unit price", "Amount"];
const INVOICE_WIDTHS = [260, 50, 100, 102];
const INVOICE_RIGHT = [false, true, true, true];
const STATEMENT_HEADER = ["Date", "Description", "Debit", "Credit", "Balance"];
const STATEMENT_WIDTHS = [80, 252, 60, 60, 60];
const STATEMENT_RIGHT = [false, false, true, true, true];

/** An amount with two decimals and a thousands comma */
function money(amount) {
    const cents = Math.round(amount * 100);
    const sign = cents < 0 ? "-" : "";
    const abs = Math.abs(cents);
    const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${sign}${whole}.${String(abs % 100).padStart(2, "0")}`;
}

function invoiceRows() {
    const rows = [];
    for (let i = 1; i <= 15; i++) {
        const unit = 10.0 + i * 2.5;
        rows.push([`Service item ${i}: consulting and support`, String(i), money(unit), money(i * unit)]);
    }
    return rows;
}

function invoiceTotals() {
    let subtotal = 0;
    for (let i = 1; i <= 15; i++) {
        subtotal += i * (10.0 + i * 2.5);
    }
    const tax = Math.round(subtotal * 13) / 100;
    return [`Subtotal ${money(subtotal)}`, `Tax (13%) ${money(tax)}`, `Total ${money(subtotal + tax)}`];
}

// The days of 2026's months (not a leap year)
const MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** 2026-01-01 plus days, ISO */
function datePlus(days) {
    let month = 0;
    while (days >= MONTH[month]) {
        days -= MONTH[month];
        month++;
    }
    return `2026-${String(month + 1).padStart(2, "0")}-${String(days + 1).padStart(2, "0")}`;
}

function statementRows() {
    const rows = [];
    let balance = 1_000_000; // in cents
    for (let i = 1; i <= 600; i++) {
        const debit = i % 3 === 0 ? i * 125 : 0;
        const credit = i % 5 === 0 ? i * 310 : 0;
        balance += credit - debit;
        rows.push([datePlus(Math.floor(i / 2)), `Transaction ${i}: payment to supplier number ${(i * 7919) % 1000}`,
            debit ? money(debit / 100) : "", credit ? money(credit / 100) : "", money(balance / 100)]);
    }
    return rows;
}

function paragraphText(s, p) {
    const sentences = [];
    for (let k = 1; k <= 6; k++) {
        sentences.push(`Sentence ${k} of paragraph ${p} in section ${s} describes the results, `
            + "the costs and the plans of the year in plain words.");
    }
    return sentences.join(" ");
}

function letterParagraph(n) {
    return Array(5)
        .fill(`We are writing to tell you about the changes to your account ${n} that take effect next month.`)
        .join(" ");
}

async function newPdf(title) {
    const pdf = await PDF.create({ title, language: "en", compliance: Compliance.PDF_A_3A_UA_1 });
    return [pdf, new Font(pdf, regularBytes), new Font(pdf, boldBytes)];
}

const line = (font, size, text, x, y) => new TextLine(font, text, { fontSize: size, x, y });
const paragraph = (font, size, text) => new Paragraph(new TextLine(font, text, { fontSize: size }));

/** A footer centered at the footer's baseline, an artifact */
function footer(page, font, text) {
    const l = new TextLine(font, text, { fontSize: FOOTER_SIZE, structureType: StructElem.ARTIFACT });
    l.setLocation((W - l.getWidth()) / 2, FOOTER_BASELINE).drawOn(page);
}

/** The PNG logo, 112 pt wide, at the top left */
function logo(pdf, page) {
    const image = new Image(pdf, logoBytes);
    const s = LOGO_W / image.getWidth();
    image.scaleBy(s, s).setLocation(M, M).setAltDescription("PDFjet").drawOn(page);
}

function cell(font, text, right, header, pad) {
    const c = new Cell(font, text).setFontSize(TABLE_SIZE)
        .setTopPadding(pad).setBottomPadding(pad).setLeftPadding(SIDE_PAD).setRightPadding(SIDE_PAD)
        .setBorders(false).setBorder(Border.BOTTOM, true).setBorderWidth(RULE).setBorderColor(0x000000);
    if (header) c.setBackgroundColor(0xE6E6E6);
    if (right) c.setTextAlignment(Alignment.RIGHT);
    return c;
}

function tableOf(regular, bold, header, rows, widths, right, pad) {
    const data = [header.map((text, c) => cell(bold, text, right[c], true, pad))];
    for (const row of rows) {
        data.push(row.map((text, c) => cell(regular, text, right[c], false, pad)));
    }
    const table = new Table().setTableData(data);
    widths.forEach((w, c) => table.setColumnWidth(c, w));
    return table;
}

async function invoice() {
    const [pdf, regular, bold] = await newPdf("Invoice INV-2026-0042");
    const page = new Page(pdf, [W, H]);
    logo(pdf, page);
    line(bold, HEADING, "Invoice INV-2026-0042", M + LOGO_W + 12, M + 36).drawOn(page);
    for (let i = 0; i < 4; i++) {
        const y = 140 + i * LEADING;
        line(regular, BODY, FROM[i], M, y).drawOn(page);
        line(regular, BODY, BILL_TO[i], BILL_TO_X, y).drawOn(page);
    }
    const table = tableOf(regular, bold, INVOICE_HEADER, invoiceRows(), INVOICE_WIDTHS, INVOICE_RIGHT, INVOICE_PAD);
    const [, end] = table.setLocation(M, 210).drawOn(page);
    invoiceTotals().forEach((text, i) => {
        const total = new TextLine(i === 2 ? bold : regular, text, { fontSize: BODY });
        total.setLocation(W - M - total.getWidth(), end + 20 + i * LEADING).drawOn(page);
    });
    const thanks = new TextLine(regular, "Thank you for your business. Payment due in 30 days.",
        { fontSize: FOOTER_SIZE });
    thanks.setLocation((W - thanks.getWidth()) / 2, INVOICE_FOOTER_BASELINE).drawOn(page);
    return pdf.complete();
}

async function statement() {
    const [pdf, regular, bold] = await newPdf("Account statement");
    regular.setSize(TABLE_SIZE);
    bold.setSize(TABLE_SIZE);
    const first = new Page(pdf, [W, H]);
    line(bold, HEADING, "Account statement", M, M + 16).drawOn(first);
    line(regular, BODY, "Account 0042-1234, 1 January to 30 December 2026", M, M + 36).drawOn(first);
    const table = new BigTable(pdf, bold, regular, [W, H])
        .setTableData(STATEMENT_HEADER, statementRows())
        .setColumnWidthsInPercent(...STATEMENT_WIDTHS.map((w) => w / TEXT_W * 100));
    // Debit, Credit and Balance are the columns of numbers: right-aligned,
    // their headers too, as in the other ports
    STATEMENT_RIGHT.forEach((right, c) => right && table.setTextAlignment(c, Alignment.RIGHT));
    table.setVerticalLines(false).setPadding(SIDE_PAD).setVerticalPadding(STATEMENT_PAD)
        .setHeaderColor(0xE6E6E6).setBorderColor(0x000000)
        .setLocation(M, M).setFirstPage(first, M + 50).setBottomMargin(M)
        .setFooter("Page {page} of {pages}", regular).setFooterFontSize(FOOTER_SIZE)
        .setFooterOffset(H - FOOTER_BASELINE)
        .complete();
    return pdf.complete();
}

async function statementTable() {
    const [pdf, regular, bold] = await newPdf("Account statement");
    const first = new Page(pdf, [W, H]);
    line(bold, HEADING, "Account statement", M, M + 16).drawOn(first);
    line(regular, BODY, "Account 0042-1234, 1 January to 30 December 2026", M, M + 36).drawOn(first);
    const table = tableOf(regular, bold, STATEMENT_HEADER, statementRows(), STATEMENT_WIDTHS, STATEMENT_RIGHT,
        STATEMENT_PAD);
    table.setLocation(M, M).setFirstPageTopMargin(M + 50).setBottomMargin(M)
        .setFooter("Page {page} of {pages}", regular).setFooterFontSize(FOOTER_SIZE)
        .setFooterOffset(H - FOOTER_BASELINE)
        .drawOn(first);
    return pdf.complete();
}

/**
 * The report's flow, as PDFjet's TextFlow lays out the other ports' report: headings, paragraphs in a TextFrame
 * that goes on over pages, images, spaces, each page with its footer "Page n"
 */
class Flow {
    constructor(pdf, font) {
        this.pdf = pdf;
        this.font = font;
        this.page = null;
        this.pages = 0;
        this.y = M;
        this.atTop = true;
    }

    newPage() {
        this.page = new Page(this.pdf, [W, H]);
        this.pages++;
        footer(this.page, this.font, `Page ${this.pages}`);
        this.y = M;
        this.atTop = true;
    }

    space(points) {
        if (this.page !== null && !this.atTop) {
            this.y += points;
            if (this.y >= LIMIT) this.newPage();
        }
    }

    /** Paragraphs, the first row on this page when it fits there, with keep points more below it */
    text(paragraphs, keep = 0, gap = undefined) {
        // The first row alone
        const probe = new TextFrame([paragraphs[0]]).setWidth(TEXT_W).setLocation(0, 0).setHeight(0.001);
        probe.skip();
        const firstRow = probe.getTextBottom();
        const frame = new TextFrame(paragraphs).setWidth(TEXT_W);
        if (gap !== undefined) frame.setParagraphGap(gap);
        if (this.page === null || (!this.atTop && this.y + firstRow + keep > LIMIT)) this.newPage();
        for (;;) {
            frame.setLocation(M, this.y).setHeight(LIMIT - this.y).drawOn(this.page);
            if (!frame.hasMoreText()) break;
            this.newPage();
        }
        this.y = frame.getTextBottom();
        this.atTop = false;
    }

    image(image) {
        if (this.page === null || (!this.atTop && this.y + image.getHeight() > LIMIT)) this.newPage();
        image.setLocation(M, this.y).drawOn(this.page);
        this.y += image.getHeight();
        this.atTop = false;
    }
}

async function report() {
    const [pdf, regular, bold] = await newPdf("Annual report 2026");
    const photos = photoBytes.map((bytes) => {
        const photo = new Image(pdf, bytes);
        let s = TEXT_W / photo.getWidth();
        if (photo.getHeight() * s > PHOTO_MAX_H) s = PHOTO_MAX_H / photo.getHeight();
        return photo.scaleBy(s, s).setAltDescription("A map");
    });
    const flow = new Flow(pdf, regular);
    const heading = (text, level) => paragraph(bold, HEADING, text).setStructureType(level);
    flow.text([heading("Annual report 2026", StructElem.H1)]);
    photos.forEach((photo, i) => {
        const s = i + 1;
        flow.space(16);
        // The heading kept with the first line after it
        flow.text([heading(`Section ${s}: Results of the year`, StructElem.H2)], 4 + LEADING);
        flow.space(4);
        const paragraphs = [];
        for (let p = 1; p <= 30; p++) {
            paragraphs.push(paragraph(regular, BODY, paragraphText(s, p)));
        }
        flow.text(paragraphs, 0, PARAGRAPH_GAP);
        flow.space(12);
        flow.image(photo);
        flow.space(4);
        flow.text([paragraph(regular, TABLE_SIZE, `Figure ${s}: map`)]);
    });
    return pdf.complete();
}

/** A letter, with the PNG logo or the SVG one */
async function letter(n, svg) {
    const [pdf, regular, bold] = await newPdf(`Letter ${n}`);
    const page = new Page(pdf, [W, H]);
    if (svg) {
        const image = new SVGImage(pdf, svgLogo);
        image.scaleBy(LOGO_W / image.getWidth()).setLocation(M, M).setAltDescription("PDFjet").drawOn(page);
    } else {
        logo(pdf, page);
    }
    line(bold, HEADING, `Dear customer ${n},`, M, 160).drawOn(page);
    const text = letterParagraph(n);
    const frame = new TextFrame([0, 1, 2].map(() => paragraph(regular, BODY, text)))
        .setLocation(M, 172).setWidth(TEXT_W).setHeight(LIMIT - 172).setParagraphGap(PARAGRAPH_GAP);
    const [, y] = frame.drawOn(page);
    line(regular, BODY, "PDFjet Software", M, y + 26).drawOn(page);
    return pdf.complete();
}

async function multilingual() {
    const [pdf, regular, bold] = await newPdf(NOTICE_TITLE);
    const page = new Page(pdf, [W, H]);
    line(bold, HEADING, NOTICE_TITLE, M, M + 16).drawOn(page);
    const paragraphs = [];
    for (const [name, text] of languages) {
        paragraphs.push(paragraph(bold, NAME_SIZE, name));
        paragraphs.push(paragraph(regular, BODY, text));
    }
    new TextFrame(paragraphs).setLocation(M, M + 24).setWidth(TEXT_W).setParagraphGap(PARAGRAPH_GAP).drawOn(page);
    return pdf.complete();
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
    const makers = {
        invoice, statement, "statement-table": statementTable, report, multilingual,
        svgletters: () => letter(1, true),
    };
    const t0 = performance.now();
    const bytes = await makers[name]();
    const ms = (performance.now() - t0).toFixed(2);
    console.log(`${LABEL} ${family} first ${name} median-ms ${ms} bytes ${bytes.length}`);
    process.exit(0);
}

const tasks = [
    ["invoice", invoice, 1],
    ["statement", statement, 1],
    ["statement-table", statementTable, 1],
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
