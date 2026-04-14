import { jsPDF } from "jspdf";
import { Document, Packer, Paragraph, ImageRun, AlignmentType } from "docx";
import { saveAs } from "file-saver";

export async function exportToPDF(frontImage: string, backImage: string, fileName: string = "ID_Card.pdf") {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const cardWidth = 85.6; // Standard ID card width in mm
  const cardHeight = 54.0; // Standard ID card height in mm
  const x = (pageWidth - cardWidth) / 2;
  const y1 = 40;
  const spacing = 10;
  const y2 = y1 + cardHeight + spacing;

  pdf.addImage(frontImage, "PNG", x, y1, cardWidth, cardHeight);
  pdf.addImage(backImage, "PNG", x, y2, cardWidth, cardHeight);
  
  pdf.save(fileName);
}

export async function exportToWord(frontImage: string, backImage: string, fileName: string = "ID_Card.docx") {
  // Convert base64 to array buffer for docx
  const frontBuffer = await fetch(frontImage).then(r => r.arrayBuffer());
  const backBuffer = await fetch(backImage).then(r => r.arrayBuffer());

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: frontBuffer,
                type: "png",
                transformation: {
                  width: 323,
                  height: 204,
                },
              }),
            ],
          }),
          new Paragraph({ children: [] }), // spacing
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: backBuffer,
                type: "png",
                transformation: {
                  width: 323,
                  height: 204,
                },
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, fileName);
}

export async function exportToImage(frontImage: string, backImage: string, fileName: string = "ID_Card.png") {
  const canvas = document.createElement("canvas");
  // A4 at 300 DPI is approx 2480 x 3508
  // But for a simple image, let's use a reasonable size
  const scale = 4;
  const cardWidth = 856 * scale;
  const cardHeight = 540 * scale;
  const spacing = 100 * scale;
  const padding = 200 * scale;

  canvas.width = cardWidth + padding * 2;
  canvas.height = cardHeight * 2 + spacing + padding * 2;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const imgFront = new Image();
  const imgBack = new Image();

  await Promise.all([
    new Promise(resolve => { imgFront.onload = resolve; imgFront.src = frontImage; }),
    new Promise(resolve => { imgBack.onload = resolve; imgBack.src = backImage; }),
  ]);

  ctx.drawImage(imgFront, padding, padding, cardWidth, cardHeight);
  ctx.drawImage(imgBack, padding, padding + cardHeight + spacing, cardWidth, cardHeight);

  canvas.toBlob((blob) => {
    if (blob) saveAs(blob, fileName);
  }, "image/png");
}
