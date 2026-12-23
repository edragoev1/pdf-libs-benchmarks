//! The fair test, PDFjet for Rust: the documents of ../SPEC.md, through the
//! crate's own API (TextLine, TextFrame, Table, BigTable, Image, SvgImage),
//! as ../go/main.go makes them with PDFjet Go.
//!
//!     ./fairbench <plex|noto> <warm|first> <warm-ups> <runs> [min-warm-seconds] [tasks]
//!
//! PDFjet for Rust tags every PDF for PDF/UA-1 (it has no untagged PDF):
//! PDF/UA-1 and PDF/A-3a, as the other ports tag theirs when the five ports
//! are compared with each other (TAGGED=1, SPEC.md).

use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Instant;

use pdfjet::big_table::BigTable;
use pdfjet::font::{FontId, runes_of};
use pdfjet::image::{Image, read_image};
use pdfjet::markdown::detached;
use pdfjet::page::Page;
use pdfjet::paragraph::Paragraph;
use pdfjet::pdf::{Compliance, PageId, Pdf, PdfOptions, joined};
use pdfjet::svg::draw_svg_on;
use pdfjet::svg_image::SvgImage;
use pdfjet::table::{ALL, BOTTOM, Cell, CellAlignment, Side, Table};
use pdfjet::text_block::Alignment;
use pdfjet::text_frame::TextFrame;
use pdfjet::text_line::TextLine;

const LABEL: &str = "pdfjet-rust";

/// The bytes allocated, all of them, as Go's TotalAlloc counts them
struct Counting;

static ALLOCATED: AtomicU64 = AtomicU64::new(0);

unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        ALLOCATED.fetch_add(layout.size() as u64, Ordering::Relaxed);
        unsafe { System.alloc(layout) }
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }
    unsafe fn alloc_zeroed(&self, layout: Layout) -> *mut u8 {
        ALLOCATED.fetch_add(layout.size() as u64, Ordering::Relaxed);
        unsafe { System.alloc_zeroed(layout) }
    }
    unsafe fn realloc(&self, ptr: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
        ALLOCATED.fetch_add(new_size as u64, Ordering::Relaxed);
        unsafe { System.realloc(ptr, layout, new_size) }
    }
}

#[global_allocator]
static GLOBAL: Counting = Counting;

// The geometry, in points, y from the top of the page, as in Common.java
const W: f64 = 612.0;
const H: f64 = 792.0;
const M: f64 = 50.0;
const TEXT_W: f64 = W - 2.0 * M;
const BODY: f64 = 10.0;
const LEADING: f64 = 13.0;
const HEADING: f64 = 16.0;
const TABLE_SIZE: f64 = 9.0;
const FOOTER_SIZE: f64 = 8.0;
const INVOICE_PAD: f64 = 3.0;
const STATEMENT_PAD: f64 = 0.75;
const SIDE_PAD: f64 = 3.0;
const RULE: f64 = 0.5;
const FOOTER_BASELINE: f64 = H - 30.0;
const INVOICE_FOOTER_BASELINE: f64 = 742.0;
const LOGO_W: f64 = 112.0;
const PHOTO_MAX_H: f64 = 400.0;
const BILL_TO_X: f64 = 330.0;
const NOTICE_TITLE: &str = "A notice in eight languages";
const NAME_SIZE: f64 = 13.0;
const PARAGRAPH_GAP: f64 = 6.0;

const FROM: [&str; 4] = ["From: PDFjet Software", "123 Main Street", "Markham ON L3R 0A1", "Canada"];
const BILL_TO: [&str; 4] = ["Bill to: Example Corp.", "456 Market Street", "Springfield IL 62701", "USA"];
const INVOICE_HEADER: [&str; 4] = ["Item", "Qty", "Unit price", "Amount"];
const INVOICE_WIDTHS: [f64; 4] = [260.0, 50.0, 100.0, 102.0];
const INVOICE_RIGHT: [bool; 4] = [false, true, true, true];
const STATEMENT_HEADER: [&str; 5] = ["Date", "Description", "Debit", "Credit", "Balance"];
const STATEMENT_WIDTHS: [f64; 5] = [80.0, 252.0, 60.0, 60.0, 60.0];
const STATEMENT_RIGHT: [bool; 5] = [false, false, true, true, true];

/// The bytes of the fonts and the images, and the notice's text, read once
struct Input {
    regular: Arc<[u8]>,
    bold: Arc<[u8]>,
    logo: Vec<u8>,
    svg_logo: String,
    photos: Vec<Vec<u8>>,
    languages: Vec<(String, String)>,
}

fn load(family: &str) -> Input {
    // The benchmark's folder, run from rust/
    let read = |path: &str| std::fs::read(format!("../{path}")).unwrap_or_else(|e| panic!("{path}: {e}"));
    // .otf, which PDFjet does best with; FONTS=ttf for the .ttf files
    let ext = if std::env::var("FONTS").as_deref() == Ok("ttf") { ".ttf" } else { ".otf" };
    let (regular, bold) = if family == "plex" {
        ("fonts/IBMPlexSans/IBMPlexSans-Regular", "fonts/IBMPlexSans/IBMPlexSans-SemiBold")
    } else {
        ("fonts/NotoSans/NotoSans-Regular", "fonts/NotoSans/NotoSans-Bold")
    };
    let notice = String::from_utf8(read("multilingual.txt")).unwrap();
    Input {
        regular: read(&format!("{regular}{ext}")).into(),
        bold: read(&format!("{bold}{ext}")).into(),
        logo: read("images/pdfjet-logo.png"),
        svg_logo: String::from_utf8(read("images/pdfjet-logo.svg")).unwrap(),
        photos: (1..=4).map(|i| read(&format!("images/photo-{i}.jpg"))).collect(),
        languages: notice
            .lines()
            .filter(|l| !l.is_empty())
            .map(|l| {
                let (name, text) = l.split_once('|').unwrap();
                (name.to_string(), text.to_string())
            })
            .collect(),
    }
}

/// An amount with two decimals and a thousands comma
fn money(amount: f64) -> String {
    let mut cents = (amount * 100.0).round() as i64;
    let sign = if cents < 0 { "-" } else { "" };
    cents = cents.abs();
    let whole = (cents / 100).to_string();
    let mut s = String::from(sign);
    for (i, c) in whole.chars().enumerate() {
        if i > 0 && (whole.len() - i) % 3 == 0 {
            s.push(',');
        }
        s.push(c);
    }
    s + &format!(".{:02}", cents % 100)
}

fn invoice_rows() -> Vec<Vec<String>> {
    (1..=15)
        .map(|i| {
            let unit = 10.00 + i as f64 * 2.50;
            vec![
                format!("Service item {i}: consulting and support"),
                i.to_string(),
                money(unit),
                money(i as f64 * unit),
            ]
        })
        .collect()
}

fn invoice_totals() -> [String; 3] {
    let subtotal: f64 = (1..=15).map(|i| i as f64 * (10.00 + i as f64 * 2.50)).sum();
    let tax = (subtotal * 13.0).round() / 100.0;
    [format!("Subtotal {}", money(subtotal)), format!("Tax (13%) {}", money(tax)), format!("Total {}", money(subtotal + tax))]
}

fn statement_rows() -> Vec<Vec<String>> {
    let mut balance: i64 = 1_000_000; // in cents
    (1..=600)
        .map(|i: i64| {
            let debit = if i % 3 == 0 { i * 125 } else { 0 };
            let credit = if i % 5 == 0 { i * 310 } else { 0 };
            balance += credit - debit;
            let blank_or = |c: i64| if c != 0 { money(c as f64 / 100.0) } else { String::new() };
            vec![
                date_plus(i / 2),
                format!("Transaction {i}: payment to supplier number {}", i * 7919 % 1000),
                blank_or(debit),
                blank_or(credit),
                money(balance as f64 / 100.0),
            ]
        })
        .collect()
}

/// 2026-01-01 plus days, ISO (2026 is not a leap year)
fn date_plus(days: i64) -> String {
    const MONTH: [i64; 12] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let (mut month, mut day) = (0, days);
    while day >= MONTH[month] {
        day -= MONTH[month];
        month += 1;
    }
    format!("2026-{:02}-{:02}", month + 1, day + 1)
}

fn paragraph_text(s: usize, p: usize) -> String {
    (1..=6)
        .map(|k| {
            format!(
                "Sentence {k} of paragraph {p} in section {s} describes the results, the costs and the plans of the \
                 year in plain words."
            )
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn letter_paragraph(n: usize) -> String {
    vec![format!("We are writing to tell you about the changes to your account {n} that take effect next month."); 5]
        .join(" ")
}

fn new_pdf(input: &Input, title: &str) -> (Pdf, FontId, FontId) {
    let mut pdf = Pdf::new(PdfOptions { compliance: Compliance::PdfA3aUa1, ..Default::default() });
    pdf.set_title(title);
    pdf.set_language("en");
    let regular = pdf.add_font(input.regular.clone()).unwrap();
    let bold = pdf.add_font(input.bold.clone()).unwrap();
    (pdf, regular, bold)
}

fn line(font: FontId, size: f64, text: &str, x: f64, y: f64) -> TextLine {
    let mut l = TextLine::new(font, size, text);
    l.set_location(x, y);
    l
}

fn paragraph(font: FontId, size: f64, text: &str) -> Paragraph {
    let mut p = Paragraph::new();
    p.add(TextLine::new(font, size, text));
    p
}

fn draw(pdf: &mut Pdf, page: PageId, l: &TextLine) {
    l.draw_on(&mut pdf.page(page));
}

/// A footer centered at the footer's baseline
fn footer(pdf: &mut Pdf, page: PageId, font: FontId, text: &str) {
    let mut l = TextLine::new(font, FOOTER_SIZE, text);
    let w = l.get_width(&pdf.fonts);
    l.set_location((W - w) / 2.0, FOOTER_BASELINE);
    l.structure_type = "Artifact".into();
    draw(pdf, page, &l);
}

/// The PNG logo, 112 pt wide, at the top left
fn logo(pdf: &mut Pdf, page: PageId, input: &Input) {
    let data = read_image(&input.logo).unwrap();
    let mut logo = Image::new(&mut pdf.core, &data);
    let s = LOGO_W / logo.width();
    logo.scale_by_width_and_height(s, s);
    logo.set_location(M, M);
    logo.set_alt_description("PDFjet");
    logo.draw_on(&mut pdf.page(page));
}

fn cell(font: FontId, text: &str, right: bool, header: bool, pad: f64, width: f64) -> Cell {
    let mut c = Cell::new(font, TABLE_SIZE, runes_of(text));
    c.set_padding(Side::Top, pad);
    c.set_padding(Side::Bottom, pad);
    c.set_padding(Side::Left, SIDE_PAD);
    c.set_padding(Side::Right, SIDE_PAD);
    c.set_border(ALL, false);
    c.set_border(BOTTOM, true);
    c.border_width = RULE;
    c.border_color = 0x000000;
    c.width = width;
    if header {
        c.set_background_color(0xE6E6E6);
    }
    if right {
        c.alignment = CellAlignment::Right;
    }
    c
}

fn table_data(
    regular: FontId,
    bold: FontId,
    header: &[&str],
    rows: &[Vec<String>],
    widths: &[f64],
    right: &[bool],
    pad: f64,
) -> Vec<Vec<Cell>> {
    let mut data = Vec::with_capacity(rows.len() + 1);
    data.push((0..header.len()).map(|c| cell(bold, header[c], right[c], true, pad, widths[c])).collect());
    for r in rows {
        data.push((0..r.len()).map(|c| cell(regular, &r[c], right[c], false, pad, widths[c])).collect());
    }
    data
}

fn invoice(input: &Input) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, "Invoice INV-2026-0042");
    let page = pdf.new_page(W, H).unwrap();
    logo(&mut pdf, page, input);
    draw(&mut pdf, page, &line(bold, HEADING, "Invoice INV-2026-0042", M + LOGO_W + 12.0, M + 36.0));
    for i in 0..4 {
        let y = 140.0 + i as f64 * LEADING;
        draw(&mut pdf, page, &line(regular, BODY, FROM[i], M, y));
        draw(&mut pdf, page, &line(regular, BODY, BILL_TO[i], BILL_TO_X, y));
    }
    let data =
        table_data(regular, bold, &INVOICE_HEADER, &invoice_rows(), &INVOICE_WIDTHS, &INVOICE_RIGHT, INVOICE_PAD);
    let mut table = Table::new(data);
    table.set_location(M, 210.0);
    let end = 210.0 + table.get_total_height(&pdf.fonts);
    table.draw_on(&mut pdf.page(page));
    for (i, text) in invoice_totals().iter().enumerate() {
        let font = if i == 2 { bold } else { regular };
        let mut total = TextLine::new(font, BODY, text);
        let w = total.get_width(&pdf.fonts);
        total.set_location(W - M - w, end + 20.0 + i as f64 * LEADING);
        draw(&mut pdf, page, &total);
    }
    let mut thanks = TextLine::new(regular, FOOTER_SIZE, "Thank you for your business. Payment due in 30 days.");
    let w = thanks.get_width(&pdf.fonts);
    thanks.set_location((W - w) / 2.0, INVOICE_FOOTER_BASELINE);
    draw(&mut pdf, page, &thanks);
    joined(pdf.complete().unwrap())
}

fn statement(input: &Input) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, "Account statement");
    pdf.fonts[regular].size = TABLE_SIZE;
    pdf.fonts[bold].size = TABLE_SIZE;
    let first = pdf.new_page(W, H).unwrap();
    draw(&mut pdf, first, &line(bold, HEADING, "Account statement", M, M + 16.0));
    draw(&mut pdf, first, &line(regular, BODY, "Account 0042-1234, 1 January to 30 December 2026", M, M + 36.0));
    let mut table = BigTable::new(bold, regular, (W, H));
    table.set_table_rows(STATEMENT_HEADER.iter().map(|s| s.to_string()).collect(), statement_rows());
    let percents: Vec<f64> = STATEMENT_WIDTHS.iter().map(|w| w / TEXT_W * 100.0).collect();
    table.set_column_widths_in_percent(&percents);
    // Debit, Credit and Balance are the columns of numbers: right-aligned,
    // their headers too, as in the other ports
    for (c, &right) in STATEMENT_RIGHT.iter().enumerate() {
        if right {
            table.set_text_alignment(c, Alignment::Right);
        }
    }
    table.set_vertical_lines(false);
    table.set_padding(SIDE_PAD).set_vertical_padding(STATEMENT_PAD);
    table.set_header_color(0xE6E6E6).set_border_color(0x000000);
    table.set_location(M, M);
    table.set_first_page(first, M + 50.0);
    table.set_bottom_margin(M);
    table.set_on_page(move |p, number, pages| {
        let text = format!("Page {number} of {pages}");
        let mut l = TextLine::new(regular, FOOTER_SIZE, &text);
        let w = l.get_width(p.fonts);
        l.set_location((W - w) / 2.0, FOOTER_BASELINE);
        l.structure_type = "Artifact".into();
        l.draw_on(p);
    });
    table.complete(&mut pdf).unwrap();
    drop(table);
    joined(pdf.complete().unwrap())
}

fn statement_table(input: &Input) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, "Account statement");
    let mut pages = vec![Page::new(W, H).unwrap()];
    {
        let mut p = detached(&mut pdf, &mut pages, 0);
        line(bold, HEADING, "Account statement", M, M + 16.0).draw_on(&mut p);
        line(regular, BODY, "Account 0042-1234, 1 January to 30 December 2026", M, M + 36.0).draw_on(&mut p);
    }
    let rows = statement_rows();
    let data = table_data(regular, bold, &STATEMENT_HEADER, &rows, &STATEMENT_WIDTHS, &STATEMENT_RIGHT, STATEMENT_PAD);
    let mut table = Table::new(data);
    table.set_location(M, M);
    table.set_first_page_top_margin(M + 50.0);
    table.set_bottom_margin(M);
    table.draw_on_pages_from(&mut pdf, &mut pages, 0, (W, H)).unwrap();
    let count = pages.len();
    for i in 0..count {
        let mut p = detached(&mut pdf, &mut pages, i);
        let text = format!("Page {} of {count}", i + 1);
        let mut l = TextLine::new(regular, FOOTER_SIZE, &text);
        let w = l.get_width(p.fonts);
        l.set_location((W - w) / 2.0, FOOTER_BASELINE);
        l.structure_type = "Artifact".into();
        l.draw_on(&mut p);
    }
    for page in pages {
        pdf.add_page(page);
    }
    joined(pdf.complete().unwrap())
}

/// The report's flow, as PDFjet's TextFlow lays out the other ports' report
/// (Rust has no TextFlow): headings, paragraphs in a TextFrame that goes on
/// over pages, images, spaces, each page with its footer "Page n"
struct Flow<'a> {
    pdf: &'a mut Pdf,
    font: FontId,
    page: Option<PageId>,
    pages: usize,
    y: f64,
    at_top: bool,
}

const LIMIT: f64 = H - M;

impl Flow<'_> {
    fn new_page(&mut self) {
        let page = self.pdf.new_page(W, H).unwrap();
        self.pages += 1;
        footer(self.pdf, page, self.font, &format!("Page {}", self.pages));
        self.page = Some(page);
        self.y = M;
        self.at_top = true;
    }

    fn space(&mut self, points: f64) {
        if self.page.is_some() && !self.at_top {
            self.y += points;
            if self.y >= LIMIT {
                self.new_page();
            }
        }
    }

    /// Paragraphs, the first row on this page when it fits there, with
    /// `keep` points more below it (a heading's next line)
    fn text(&mut self, paragraphs: Vec<Paragraph>, keep: f64, gap: Option<f64>) {
        let first_row = {
            let mut probe = TextFrame::new(vec![paragraphs[0].clone()]);
            probe.set_width(TEXT_W);
            probe.set_location(0.0, 0.0);
            probe.set_height(0.001); // The first row alone
            probe.draw_on(&self.pdf.fonts, None);
            probe.get_text_bottom()
        };
        let mut frame = TextFrame::new(paragraphs);
        frame.set_width(TEXT_W);
        if let Some(gap) = gap {
            frame.set_paragraph_gap(gap);
        }
        if self.page.is_none() || (!self.at_top && self.y + first_row + keep > LIMIT) {
            self.new_page();
        }
        loop {
            frame.set_location(M, self.y);
            frame.set_height(LIMIT - self.y);
            let mut p = self.pdf.page(self.page.unwrap());
            let fonts = p.fonts;
            frame.draw_on(fonts, Some(&mut p));
            if !frame.has_more_text() {
                break;
            }
            self.new_page();
        }
        self.y = frame.get_text_bottom();
        self.at_top = false;
    }

    fn image(&mut self, mut image: Image) {
        if self.page.is_none() || (!self.at_top && self.y + image.height() > LIMIT) {
            self.new_page();
        }
        image.set_location(M, self.y);
        image.draw_on(&mut self.pdf.page(self.page.unwrap()));
        self.y += image.height();
        self.at_top = false;
    }
}

fn report(input: &Input) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, "Annual report 2026");
    let mut photos = Vec::with_capacity(4);
    for bytes in &input.photos {
        let data = read_image(bytes).unwrap();
        let mut photo = Image::new(&mut pdf.core, &data);
        let mut s = TEXT_W / photo.width();
        if photo.height() * s > PHOTO_MAX_H {
            s = PHOTO_MAX_H / photo.height();
        }
        photo.scale_by_width_and_height(s, s);
        photo.set_alt_description("A map");
        photos.push(photo);
    }
    let mut flow = Flow { pdf: &mut pdf, font: regular, page: None, pages: 0, y: M, at_top: true };
    let heading = |text: &str, level: &str| {
        let mut p = paragraph(bold, HEADING, text);
        p.set_structure_type(level);
        p
    };
    flow.text(vec![heading("Annual report 2026", "H1")], 0.0, None);
    for (s, photo) in (1..=4).zip(photos) {
        flow.space(16.0);
        // The heading kept with the first line after it
        flow.text(vec![heading(&format!("Section {s}: Results of the year"), "H2")], 4.0 + LEADING, None);
        flow.space(4.0);
        flow.text((1..=30).map(|p| paragraph(regular, BODY, &paragraph_text(s, p))).collect(), 0.0, Some(PARAGRAPH_GAP));
        flow.space(12.0);
        flow.image(photo);
        flow.space(4.0);
        flow.text(vec![paragraph(regular, TABLE_SIZE, &format!("Figure {s}: map"))], 0.0, None);
    }
    joined(pdf.complete().unwrap())
}

/// A letter, with the PNG logo or the SVG one
fn letter(input: &Input, n: usize, svg: bool) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, &format!("Letter {n}"));
    let page = pdf.new_page(W, H).unwrap();
    if svg {
        let mut logo = SvgImage::new(&input.svg_logo).unwrap();
        logo.scale_by(LOGO_W / logo.get_width());
        logo.set_location(M, M);
        draw_svg_on(&mut pdf.page(page), &logo, "PDFjet", "en", None, None).unwrap();
    } else {
        logo(&mut pdf, page, input);
    }
    draw(&mut pdf, page, &line(bold, HEADING, &format!("Dear customer {n},"), M, 160.0));
    let text = letter_paragraph(n);
    let mut frame = TextFrame::new((0..3).map(|_| paragraph(regular, BODY, &text)).collect());
    frame.set_location(M, 172.0);
    frame.set_width(TEXT_W);
    frame.set_height(LIMIT - 172.0);
    frame.set_paragraph_gap(PARAGRAPH_GAP);
    let (_, y) = {
        let mut p = pdf.page(page);
        let fonts = p.fonts;
        frame.draw_on(fonts, Some(&mut p))
    };
    draw(&mut pdf, page, &line(regular, BODY, "PDFjet Software", M, y + 26.0));
    joined(pdf.complete().unwrap())
}

fn multilingual(input: &Input) -> Vec<u8> {
    let (mut pdf, regular, bold) = new_pdf(input, NOTICE_TITLE);
    let page = pdf.new_page(W, H).unwrap();
    draw(&mut pdf, page, &line(bold, HEADING, NOTICE_TITLE, M, M + 16.0));
    let mut paragraphs = Vec::with_capacity(2 * input.languages.len());
    for (name, text) in &input.languages {
        paragraphs.push(paragraph(bold, NAME_SIZE, name));
        paragraphs.push(paragraph(regular, BODY, text));
    }
    let mut frame = TextFrame::new(paragraphs);
    frame.set_location(M, M + 24.0);
    frame.set_width(TEXT_W);
    frame.set_paragraph_gap(PARAGRAPH_GAP);
    {
        let mut p = pdf.page(page);
        let fonts = p.fonts;
        frame.draw_on(fonts, Some(&mut p));
    }
    joined(pdf.complete().unwrap())
}

fn letters(input: &Input) -> Vec<u8> {
    (1..=1000).map(|n| letter(input, n, false)).last().unwrap()
}

fn svg_letters(input: &Input) -> Vec<u8> {
    (1..=1000).map(|n| letter(input, n, true)).last().unwrap()
}

fn ms(t: Instant) -> f64 {
    t.elapsed().as_secs_f64() * 1000.0
}

type Task = fn(&Input) -> Vec<u8>;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let (family, mode) = (args[1].as_str(), args[2].as_str());
    let warm: usize = args[3].parse().unwrap();
    let runs: usize = args[4].parse().unwrap();
    let min_warm_seconds: f64 = args.get(5).map(|s| s.parse().unwrap()).unwrap_or(3.0);
    let only = args.get(6).cloned().unwrap_or("invoice,statement,statement-table,report,letters,svgletters,multilingual".into());
    let input = load(family);
    let out_dir = format!("out-{family}");
    std::fs::create_dir_all(&out_dir).unwrap();

    if mode == "first" {
        // The first document of a fresh process: the invoice unless another
        // is named, and one letter for the letters
        let name = args.get(6).map(String::as_str).unwrap_or("invoice");
        let maker: Task = match name {
            "invoice" => invoice,
            "statement" => statement,
            "statement-table" => statement_table,
            "report" => report,
            "multilingual" => multilingual,
            "svgletters" => |i| letter(i, 1, true),
            _ => panic!("no document {name}"),
        };
        let t0 = Instant::now();
        let pdf = maker(&input);
        println!("{LABEL} {family} first {name} median-ms {:.2} bytes {}", ms(t0), pdf.len());
        return;
    }

    let tasks: [(&str, Task, u64); 7] = [
        ("invoice", invoice, 1),
        ("statement", statement, 1),
        ("statement-table", statement_table, 1),
        ("report", report, 1),
        ("letters", letters, 1000),
        ("multilingual", multilingual, 1),
        ("svgletters", svg_letters, 1000),
    ];
    let only: Vec<&str> = only.split(',').collect();
    for (name, run, docs) in tasks {
        if !only.contains(&name) {
            continue;
        }
        // Letters: timed as the whole batch, 2 warm-up batches, 5 timed runs
        let (w, r, min_seconds) =
            if docs > 1 { (warm.min(2), runs.min(5), 0.0) } else { (warm, runs, min_warm_seconds) };
        let start = Instant::now();
        let mut i = 0;
        while i < w || start.elapsed().as_secs_f64() < min_seconds {
            run(&input);
            i += 1;
        }
        let mut times = Vec::with_capacity(r);
        let mut alloc = Vec::with_capacity(r);
        let mut pdf = Vec::new();
        for _ in 0..r {
            let a = ALLOCATED.load(Ordering::Relaxed);
            let t0 = Instant::now();
            pdf = run(&input);
            times.push(ms(t0));
            alloc.push((ALLOCATED.load(Ordering::Relaxed) - a) / docs);
        }
        times.sort_by(f64::total_cmp);
        alloc.sort();
        std::fs::write(format!("{out_dir}/{LABEL}-{name}.pdf"), &pdf).unwrap();
        println!(
            "{LABEL} {family} {name} median-ms {:.2} min-ms {:.2} max-ms {:.2} bytes {} alloc-bytes {}",
            times[r / 2],
            times[0],
            times[r - 1],
            pdf.len(),
            alloc[r / 2]
        );
    }
}
