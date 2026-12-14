/*
 * Report.java
 *
 * The report of the benchmark, as a landscape PDF made with PDFjet: pages of
 * bar charts, one for each measurement, the best of each in navy, and after
 * them the article, drawn from its Markdown, with its tables in an appendix. The figures of the charts
 * come from charts.txt and the tables of the article from the raw results,
 * both written by make-tables.py, so that no figure is typed by hand.
 *
 *   ./make-report.sh
 */
import com.pdfjet.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

public class Report {
    static final float W = 792f, H = 612f, M = 48f, TW = W - 2 * M;
    static final int INK = 0x22262B, MUTED = 0x5F6873, NAVY = 0x1F3A5F;
    static final String FONTS = System.getProperty("user.home") + "/Projects/pdfjet/resources/fonts/";

    static Font font(PDF pdf, String file, float size) throws Exception {
        Font font = new Font(pdf, new FileInputStream(FONTS + file));
        font.setSize(size);
        return font;
    }

    public static void main(String[] args) throws Exception {
        String markdownFile = args[0], chartsFile = args[1], out = args[2];
        PDF pdf = new PDF(new BufferedOutputStream(new FileOutputStream(out)));
        pdf.setTitle("Generating PDFs in Java: a reproducible benchmark of four libraries");

        List<Page> pages = new ArrayList<>();
        // charts.txt: the charts of the first page, then for each other page a
        // line "#page|heading" and its charts; "#caption" starts a row
        List<List<String>> groups = new ArrayList<>();
        groups.add(new ArrayList<>());
        for (String line : Files.readAllLines(Paths.get(chartsFile), StandardCharsets.UTF_8)) {
            if (line.startsWith("#page|")) {
                groups.add(new ArrayList<>());
            }
            groups.get(groups.size() - 1).add(line);
        }
        // The article's first two paragraphs, who wrote the benchmark and the
        // request to tell us of a library used badly, go on the first page,
        // above the charts, where every reader sees them
        String text = new String(Files.readAllBytes(Paths.get(markdownFile)), StandardCharsets.UTF_8);
        int request = text.indexOf("**If we have configured");
        int end = text.indexOf("\n\n", request);
        String[] lead = text.substring(0, end).split("\n\n");
        text = text.substring(end + 2);
        // A table cell of a bold check mark and words after it, as
        // "**✓** with Bouncy Castle", all in bold: a cell of Markdown has one
        // font, and the check mark alone cannot be bold, as on the web page
        text = text.replaceAll("\\| \\*\\*✓\\*\\* ([^|*]+?) (?=\\|)", "| **✓ $1** ");
        pages.add(chartsPage(pdf, groups.get(0), plain(lead[0]), plain(lead[1])));
        for (int i = 1; i < groups.size(); i++) {
            pages.add(moreChartsPage(pdf, groups.get(i)));
        }

        // The article, in the fonts and colors of md2pdf, in a column of
        // reading width
        float size = 10.5f;
        Markdown markdown = new Markdown(
                font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", size),
                font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", size),
                font(pdf, "IBMPlexSans/IBMPlexSans-Italic.otf", size),
                font(pdf, "IBMPlexSans/IBMPlexSans-SemiBoldItalic.otf", size),
                font(pdf, "CascadiaMono/CascadiaMono-Regular.otf", size * 0.86f))
                .setHeadingColor(NAVY)
                .setLinkColor(0x0969DA)
                .setFullWidthTables(true)
                .setMargins(96f, 48f, 96f, 54f);
        // The appendix starts on a page of its own, as each drawOn does
        int appendix = text.indexOf("\n## Appendix");
        if (appendix == -1) {
            markdown.drawOn(pdf, text, pages, Letter.LANDSCAPE);
        } else {
            markdown.drawOn(pdf, text.substring(0, appendix), pages, Letter.LANDSCAPE);
            markdown.drawOn(pdf, text.substring(appendix + 1), pages, Letter.LANDSCAPE);
        }

        Font small = font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", 8f);
        for (int i = 0; i < pages.size(); i++) {
            TextLine number = new TextLine(small, (i + 1) + " / " + pages.size()).setTextColor(MUTED);
            pages.get(i).addFooter(number, 30f);
        }
        pdf.addPages(pages);
        pdf.complete();
    }

    // The first page: the title, what was tested, who made the benchmark and
    // the request to tell us of a library used badly, and a bar chart for each
    // of its lines of charts.txt.
    // The paragraph of Markdown as plain text: its lines joined, its bold
    // marks left out.
    static String plain(String markdown) {
        return markdown.replace("**", "").replaceAll("\\s*\n\\s*", " ").trim();
    }

    static Page chartsPage(PDF pdf, List<String> charts, String author, String request) throws Exception {
        Page page = new Page(pdf, Letter.LANDSCAPE, Page.DETACHED);
        Font title = font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 22f);
        Font semi = font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 10f);
        Font note = font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", 10f);
        // Who wrote it, in italic a point larger, so that it stands out (the
        // owner, 5 November 2026)
        Font authorFont = font(pdf, "IBMPlexSans/IBMPlexSans-Italic.otf", 11f);

        page.setBrushColor(NAVY);
        page.fillRect(M, M - 6f, 36f, 4f);
        new TextLine(title, "Generating PDFs in Java: four libraries compared").setTextColor(INK)
                .setStructureType(StructElem.H1).setLocation(M, M + 22f).drawOn(page);
        List<Paragraph> intro = new ArrayList<>();
        // The fonts of the test in semibold
        Paragraph text = new Paragraph();
        text.add(new TextLine(note, "Five business documents and a batch of letters, made by each library "
                + "the way its own documentation shows, every PDF checked, in").setTextColor(MUTED));
        text.add(new TextLine(semi, "IBM Plex Sans").setTextColor(INK));
        text.addJoined(new TextLine(note, ", and all of them again in").setTextColor(MUTED));
        text.add(new TextLine(semi, "Noto Sans").setTextColor(INK));
        text.addJoined(new TextLine(note, ". The other measurements, the features of each library, "
                + "the method and the tables of every figure are on the pages after this one.").setTextColor(MUTED));
        intro.add(text);
        // Who wrote it, and the request, in bold
        Paragraph who = new Paragraph();
        who.add(new TextLine(authorFont, author).setTextColor(INK));
        intro.add(who);
        Paragraph ask = new Paragraph();
        ask.add(new TextLine(semi, request).setTextColor(INK));
        intro.add(ask);
        TextFrame frame = new TextFrame(intro).setLocation(M, M + 31f).setWidth(TW).setParagraphGap(5f);
        frame.drawOn(page);
        float below = lowerIsBetter(page, semi, frame.getTextBottom() + 16f, charts);

        // The libraries, their versions and licenses, are in the article's
        // table of them: the first page has the room for who wrote it instead
        drawCharts(pdf, page, charts, below + 10f);
        return page;
    }

    // The line on every page of charts, in bold, that says how to read them,
    // and on a page with PDFBox's charts the line of its double asterisk; it
    // returns the baseline of the last line.
    static float lowerIsBetter(Page page, Font semi, float y, List<String> charts) throws Exception {
        new TextLine(semi, "Lower is better, and the best is in navy. Each chart starts at zero and is scaled to its own largest value.").setTextColor(INK)
                .setLocation(M, y).drawOn(page);
        if (charts.stream().anyMatch(line -> line.contains("PDFBox **="))) {
            y += 14f;
            new TextLine(semi, "PDFBox ** has no table, text wrapping or page flow: its pages are laid out by the benchmark's own code, which does not come with PDFBox.").setTextColor(INK)
                    .setLocation(M, y).drawOn(page);
        }
        return y;
    }

    // A page of more charts, under its heading and the line that says how to
    // read them.
    static Page moreChartsPage(PDF pdf, List<String> charts) throws Exception {
        Page page = new Page(pdf, Letter.LANDSCAPE, Page.DETACHED);
        Font semi = font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 15f);
        Font note = font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", 10f);
        String[] head = charts.get(0).split("\\|", 2);
        page.setBrushColor(NAVY);
        page.fillRect(M, M - 6f, 36f, 4f);
        new TextLine(semi, head[1]).setTextColor(INK)
                .setStructureType(StructElem.H2).setLocation(M, M + 16f).drawOn(page);
        float below = lowerIsBetter(page, font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 10f), M + 36f, charts);
        drawCharts(pdf, page, charts.subList(1, charts.size()), below + 14f);
        return page;
    }

    // A bar chart for each line, five to a row, the best (the lowest) of each
    // highlighted; a line "#caption|header|note" starts a row under its header
    // and the font its tests use. Returns the bottom of the last row.
    static float drawCharts(PDF pdf, Page page, List<String> charts, float top) throws Exception {
        Font semi = font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 10f);
        Font regular = font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", 8.5f);
        Font header = font(pdf, "IBMPlexSans/IBMPlexSans-SemiBold.otf", 11f);
        Font note = font(pdf, "IBMPlexSans/IBMPlexSans-Regular.otf", 10f);
        float gap = 12f;
        int perRow = 5;
        float cw = (TW - (perRow - 1) * gap) / perRow;
        float rowBottom = top;
        boolean drawn = false;
        int column = 0;
        for (String line : charts) {
            if (line.startsWith("#caption|")) {
                String[] caption = line.split("\\|", 3);
                if (drawn) {
                    top = rowBottom + 2 * gap;
                }
                Paragraph paragraph = new Paragraph();
                paragraph.add(new TextLine(header, caption[1] + ".").setTextColor(INK));
                paragraph.add(new TextLine(note, caption[2]).setTextColor(MUTED));
                List<Paragraph> paragraphs = new ArrayList<>();
                paragraphs.add(paragraph);
                new TextFrame(paragraphs).setLocation(M, top).setWidth(TW).drawOn(page);
                top += 22f;
                rowBottom = top;
                column = 0;
                continue;
            }
            if (column == perRow) {
                top = rowBottom + 2 * gap;
                column = 0;
            }
            drawn = true;
            String[] fields = line.split("\\|");
            float x = M + column * (cw + gap);
            column++;
            // As many decimals as the figures of the tables have
            int digits = 0;
            for (int i = 2; i < fields.length; i++) {
                String label = fields[i].split("=", 4)[2].split(" ")[0];
                if (label.contains(".")) {
                    digits = Math.max(digits, label.length() - label.indexOf('.') - 1);
                }
            }
            SimpleBarChart chart = new SimpleBarChart(semi, regular)
                    .setTitle(fields[0]).setSubtitle(fields[1])
                    .setFractionDigits(digits);
            int best = 0;
            float bestValue = Float.MAX_VALUE;
            for (int i = 2; i < fields.length; i++) {
                // name=value=label=unrounded: the bar as the label shows it,
                // the best by the value before it was rounded
                String[] part = fields[i].split("=", 4);
                chart.add(part[0], Float.parseFloat(part[1]));
                float unrounded = Float.parseFloat(part[3]);
                if (unrounded < bestValue) {
                    bestValue = unrounded;
                    best = i - 2;
                }
            }
            chart.setHighlight(best).setLocation(x, top).setWidth(cw);
            float[] xy = chart.drawOn(page);
            rowBottom = Math.max(rowBottom, xy[1]);
        }
        return rowBottom;
    }
}
