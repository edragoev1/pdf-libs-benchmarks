// swift-tools-version:5.9
import Foundation
import PackageDescription

// PDFjet Swift from source: the folder of the PDFJET environment variable
// (run.sh sets it), else ~/Projects/pdfjet beside this benchmark. Its
// identity is its folder's name, so the folder must be named "pdfjet".
let pdfjet = ProcessInfo.processInfo.environment["PDFJET"] ?? "../../pdfjet"
let package = Package(
    name: "Bench",
    dependencies: [
        .package(path: pdfjet),
    ],
    targets: [
        // Counts the bytes each thread allocates (malloc replaced, Linux)
        .target(name: "AllocCount"),
        .executableTarget(name: "Bench", dependencies: ["AllocCount", .product(name: "PDFjet", package: "pdfjet")]),
    ]
)
