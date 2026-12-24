// Mac PowerPoint drops picture hyperlinks when it saves a PDF. Run after export_pdf.applescript on the final deck:
//   swift tools/momo/lib/pdf_links.swift contests/momo-tech-contest/submission/final/Innate-slides-final.pdf
import PDFKit

let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let doc = PDFDocument(url: url), doc.pageCount == 10, let page = doc.page(at: 9) else { fatalError("expected the 10-page deck") }
// page 10, points from the bottom left: QR code, website line, GitHub line
for (rect, link) in [(CGRect(x: 674, y: 264, width: 108, height: 108), "https://innate.odylytics.com"),
                     (CGRect(x: 670, y: 235, width: 158, height: 17), "https://innate.odylytics.com"),
                     (CGRect(x: 670, y: 216, width: 223, height: 18), "https://github.com/Odylytics/Innate_Odylytics")] {
    let a = PDFAnnotation(bounds: rect, forType: .link, withProperties: nil)
    a.action = PDFActionURL(url: URL(string: link)!)
    a.border = { let b = PDFBorder(); b.lineWidth = 0; return b }()
    page.addAnnotation(a)
}
guard doc.write(to: url) else { fatalError("could not write the PDF") }
