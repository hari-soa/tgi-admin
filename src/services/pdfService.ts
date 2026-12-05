import PDFDocument from "pdfkit";
import path from "path";
import {
  AnnualTranscript,
  ExamKey,
  ExamReportCard,
  ExamReportCardsDocument,
  GradeSummary,
  RosterStudent,
} from "../models/examExportModel";
import { EXAM_DEFINITIONS, getExamShortTitle, getExamTitle } from "../utils/exams";

type PdfDocument = PDFKit.PDFDocument;

interface TableCell {
  text: string;
  width: number;
  label?: string;
  isBold?: boolean;
  align?: "left" | "center";
}

const LOGO_PATH = path.join(__dirname, "../../assets/logo-tgi.jpg");

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";

const PAGE_MARGIN = 28;
const LOGO_SIZE = 46;
const LETTERHEAD_FONT_SIZE = 8;
const LETTERHEAD_LINE_HEIGHT = 11;
const IDENTITY_FONT_SIZE = 9;
const IDENTITY_LINE_HEIGHT = 13;
const TITLE_FONT_SIZE = 10;

const TABLE_LINE_WIDTH = 0.8;
const CELL_PADDING = 4;
const DEFAULT_ROW_HEIGHT = 20;
const MAX_TABLE_FONT_SIZE = 9;
const MIN_TABLE_FONT_SIZE = 5;
const FONT_SIZE_TO_ROW_HEIGHT_RATIO = 0.5;

const SIGNATURE_FONT_SIZE = 9;
const SIGNATURE_LABEL_OFFSET_FROM_BOTTOM = 100;
const DIRECTOR_NAME_OFFSET_FROM_BOTTOM = 40;
const TABLE_TO_SIGNATURE_GAP = 12;
const DIRECTOR_BLOCK_WIDTH = 140;
const HOLDER_SIGNATURE_INSET = 20;
const DIRECTOR_NAME = "Pr RAMBATOSON Raymond Sj";

const REPORT_CARDS_PER_PAGE = 2;
const REPORT_CARD_GAP = 30;
const REPORT_CARD_EXAM_TITLE_OFFSET = 62;
const REPORT_CARD_IDENTITY_OFFSET = 82;
const REPORT_CARD_TABLE_OFFSET = 128;
const REPORT_CARD_SUBJECT_WIDTH_RATIO = 0.55;
const REPORT_CARD_COEFFICIENT_WIDTH_RATIO = 0.2;
const REPORT_CARD_AVERAGE_WIDTH_RATIO = 0.65;
const REPORT_CARD_TITLE_WIDTH = 170;

const TRANSCRIPT_TITLE_OFFSET = 14;
const TRANSCRIPT_IDENTITY_OFFSET = 74;
const TRANSCRIPT_TABLE_OFFSET = 124;
const TRANSCRIPT_SUMMARY_HEIGHT = 40;
const TRANSCRIPT_SUMMARY_GAP = 12;
const TRANSCRIPT_SUBJECT_WIDTH_RATIO = 0.26;
const TRANSCRIPT_COEFFICIENT_WIDTH_RATIO = 0.07;
const TRANSCRIPT_TITLE_LEFT_INSET = 280;

const AVERAGE_UNAVAILABLE_TEXT = "…/20";
const RANK_UNAVAILABLE_TEXT = "-";
const EMPTY_CELL_TEXT = "";
const LABEL_SEPARATOR = " ";
const NUMBER_LABEL_SEPARATOR = "";

const INSTITUTION_NAME_WORDS = ["Technologie", "Générale", "Industrielle"];
const SCHOOL_NAME = "Collège Saint Michel AMPARIBE";
const SCHOOL_POST_BOX = "BP; 3832";

const CLASS_GROUP_TITLES: Record<string, string> = {
  SECONDE: "SECONDE",
  PREMIERE: "PREMIÈRE",
  TERMINALE: "TERMINALE",
  ANCIEN: "ANCIEN",
};

const DECISION_TEXTS: Record<string, string> = {
  PROMOTE: "Admis(e) en classe supérieure",
  REPEAT: "Redoublement",
  ORIENTED: "Orienté(e)",
  PENDING: "",
};

const formatNumber = (value: number): string => String(value).replace(".", ",");

const formatAverage = (average: number | null): string =>
  average === null ? AVERAGE_UNAVAILABLE_TEXT : `${formatNumber(average)}/20`;

const formatRank = (rank: number | null): string => {
  if (rank === null) {
    return RANK_UNAVAILABLE_TEXT;
  }
  return rank === 1 ? "1er" : `${rank}e`;
};

const formatGrade = (grade: number | null): string =>
  grade === null ? EMPTY_CELL_TEXT : formatNumber(grade);

const formatSummaryTotal = (summary: GradeSummary): string =>
  summary.average === null ? EMPTY_CELL_TEXT : formatNumber(summary.totalGrade);

const formatAcademicYear = (academicYear: string): string =>
  academicYear.replace("-", "–");

const getClassTitle = (classGroup: string): string =>
  `CLASSE DE ${CLASS_GROUP_TITLES[classGroup] ?? classGroup}`;

const getTableFontSize = (rowHeight: number): number =>
  Math.max(
    MIN_TABLE_FONT_SIZE,
    Math.min(MAX_TABLE_FONT_SIZE, rowHeight * FONT_SIZE_TO_ROW_HEIGHT_RATIO),
  );

const getSignatureLabelY = (doc: PdfDocument): number =>
  doc.page.height - SIGNATURE_LABEL_OFFSET_FROM_BOTTOM;

const getDirectorNameY = (doc: PdfDocument): number =>
  doc.page.height - DIRECTOR_NAME_OFFSET_FROM_BOTTOM;

const computeRowHeight = (
  tableTop: number,
  tableBottomLimit: number,
  rowCount: number,
): number =>
  Math.min(DEFAULT_ROW_HEIGHT, (tableBottomLimit - tableTop) / rowCount);

const fitText = (doc: PdfDocument, text: string, maxWidth: number): string =>
  text.length <= 1 || doc.widthOfString(text) <= maxWidth
    ? text
    : fitText(doc, `${text.slice(0, -2).trimEnd()}…`, maxWidth);

const createPdfBuffer = (
  renderDocument: (doc: PdfDocument) => void,
): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 0 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    renderDocument(doc);
    doc.end();
  });

const drawInstitutionName = (
  doc: PdfDocument,
  textX: number,
  textY: number,
): void => {
  doc.fontSize(LETTERHEAD_FONT_SIZE);
  INSTITUTION_NAME_WORDS.reduce((wordX, word) => {
    const initial = word[0];
    const remainder = word.slice(1);

    doc.font(FONT_BOLD);
    const initialWidth = doc.widthOfString(initial);
    doc.text(initial, wordX, textY, { lineBreak: false });

    doc.font(FONT_REGULAR);
    const remainderWidth = doc.widthOfString(remainder);
    const spaceWidth = doc.widthOfString(" ");
    doc.text(remainder, wordX + initialWidth, textY, { lineBreak: false });

    return wordX + initialWidth + remainderWidth + spaceWidth;
  }, textX);
};

const drawLetterhead = (
  doc: PdfDocument,
  originX: number,
  originY: number,
): void => {
  const textX = originX + LOGO_SIZE + 8;

  doc.image(LOGO_PATH, originX, originY, { fit: [LOGO_SIZE, LOGO_SIZE] });
  drawInstitutionName(doc, textX, originY + 4);
  doc
    .font(FONT_REGULAR)
    .fontSize(LETTERHEAD_FONT_SIZE)
    .text(SCHOOL_NAME, textX, originY + 4 + LETTERHEAD_LINE_HEIGHT, {
      lineBreak: false,
    })
    .text(SCHOOL_POST_BOX, textX, originY + 4 + 2 * LETTERHEAD_LINE_HEIGHT, {
      lineBreak: false,
    });
};

const drawLabelledText = (
  doc: PdfDocument,
  label: string,
  value: string,
  textX: number,
  textY: number,
  fontSize: number,
  separator: string = LABEL_SEPARATOR,
): void => {
  doc.font(FONT_BOLD).fontSize(fontSize);
  const labelText = `${label}${separator}`;
  const labelWidth = doc.widthOfString(labelText);
  doc.text(labelText, textX, textY, { lineBreak: false });
  doc
    .font(FONT_REGULAR)
    .text(value, textX + labelWidth, textY, { lineBreak: false });
};

const drawIdentity = (
  doc: PdfDocument,
  student: RosterStudent,
  originX: number,
  originY: number,
): void => {
  drawLabelledText(doc, "Nom:", student.lastName, originX, originY, IDENTITY_FONT_SIZE);
  drawLabelledText(
    doc,
    "Prénom:",
    student.firstName,
    originX,
    originY + IDENTITY_LINE_HEIGHT,
    IDENTITY_FONT_SIZE,
  );
  drawLabelledText(
    doc,
    "N°",
    String(student.classRollNumber),
    originX,
    originY + 2 * IDENTITY_LINE_HEIGHT,
    IDENTITY_FONT_SIZE,
    NUMBER_LABEL_SEPARATOR,
  );
};

const drawSignatures = (
  doc: PdfDocument,
  originX: number,
  areaWidth: number,
): void => {
  const directorX = originX + areaWidth - DIRECTOR_BLOCK_WIDTH;

  doc
    .font(FONT_BOLD)
    .fontSize(SIGNATURE_FONT_SIZE)
    .text(
      "Signature du Titulaire",
      originX + HOLDER_SIGNATURE_INSET,
      getSignatureLabelY(doc),
      { lineBreak: false },
    )
    .text("Le Directeur", directorX, getSignatureLabelY(doc), {
      width: DIRECTOR_BLOCK_WIDTH,
      align: "center",
      lineBreak: false,
    });
  doc
    .font(FONT_REGULAR)
    .text(DIRECTOR_NAME, directorX, getDirectorNameY(doc), {
      width: DIRECTOR_BLOCK_WIDTH,
      align: "center",
      lineBreak: false,
    });
};

const drawLabelledCell = (
  doc: PdfDocument,
  cell: TableCell,
  cellX: number,
  textY: number,
  fontSize: number,
): void => {
  const labelText = `${cell.label} `;
  doc.font(FONT_BOLD).fontSize(fontSize);
  const labelWidth = doc.widthOfString(labelText);
  doc.font(FONT_REGULAR);
  const valueWidth = doc.widthOfString(cell.text);
  const startX = cellX + (cell.width - labelWidth - valueWidth) / 2;

  doc
    .font(FONT_BOLD)
    .text(labelText, startX, textY, { lineBreak: false })
    .font(FONT_REGULAR)
    .text(cell.text, startX + labelWidth, textY, { lineBreak: false });
};

const drawTableCell = (
  doc: PdfDocument,
  cell: TableCell,
  cellX: number,
  cellY: number,
  rowHeight: number,
  fontSize: number,
): void => {
  doc
    .lineWidth(TABLE_LINE_WIDTH)
    .rect(cellX, cellY, cell.width, rowHeight)
    .stroke();

  doc.font(cell.isBold ? FONT_BOLD : FONT_REGULAR).fontSize(fontSize);
  const textY = cellY + (rowHeight - doc.currentLineHeight()) / 2;

  if (cell.label) {
    drawLabelledCell(doc, cell, cellX, textY, fontSize);
    return;
  }

  const textWidth = cell.width - 2 * CELL_PADDING;
  doc.text(fitText(doc, cell.text, textWidth), cellX + CELL_PADDING, textY, {
    width: textWidth,
    align: cell.align ?? "center",
    lineBreak: false,
  });
};

const drawTableRow = (
  doc: PdfDocument,
  cells: TableCell[],
  originX: number,
  originY: number,
  rowHeight: number,
  fontSize: number,
): void => {
  cells.reduce((cellX, cell) => {
    drawTableCell(doc, cell, cellX, originY, rowHeight, fontSize);
    return cellX + cell.width;
  }, originX);
};

const drawTableRows = (
  doc: PdfDocument,
  rows: TableCell[][],
  originX: number,
  originY: number,
  rowHeight: number,
): void => {
  const fontSize = getTableFontSize(rowHeight);
  rows.forEach((cells, rowIndex) => {
    drawTableRow(
      doc,
      cells,
      originX,
      originY + rowIndex * rowHeight,
      rowHeight,
      fontSize,
    );
  });
};

const drawExamReportCard = (
  doc: PdfDocument,
  reportCard: ExamReportCard,
  classGroup: string,
  exam: ExamKey,
  originX: number,
  reportCardWidth: number,
): void => {
  const originY = PAGE_MARGIN;
  const tableTop = originY + REPORT_CARD_TABLE_OFFSET;
  const tableBottomLimit = getSignatureLabelY(doc) - TABLE_TO_SIGNATURE_GAP;
  const rowCount = reportCard.rows.length + 3;
  const rowHeight = computeRowHeight(tableTop, tableBottomLimit, rowCount);

  const subjectWidth = reportCardWidth * REPORT_CARD_SUBJECT_WIDTH_RATIO;
  const coefficientWidth =
    reportCardWidth * REPORT_CARD_COEFFICIENT_WIDTH_RATIO;
  const gradeWidth = reportCardWidth - subjectWidth - coefficientWidth;
  const averageWidth = reportCardWidth * REPORT_CARD_AVERAGE_WIDTH_RATIO;

  drawLetterhead(doc, originX, originY);

  doc
    .font(FONT_BOLD)
    .fontSize(TITLE_FONT_SIZE)
    .text(
      "BULLETIN DE NOTES",
      originX + reportCardWidth - REPORT_CARD_TITLE_WIDTH,
      originY + 4,
      { width: REPORT_CARD_TITLE_WIDTH, align: "center", lineBreak: false },
    )
    .text(
      getClassTitle(classGroup),
      originX + reportCardWidth - REPORT_CARD_TITLE_WIDTH,
      originY + 4 + LETTERHEAD_LINE_HEIGHT + 2,
      { width: REPORT_CARD_TITLE_WIDTH, align: "center", lineBreak: false },
    )
    .text(
      `RESULTAT DE L’EXAMEN ${getExamTitle(exam)}`,
      originX,
      originY + REPORT_CARD_EXAM_TITLE_OFFSET,
      { width: reportCardWidth, align: "center", lineBreak: false },
    );

  drawIdentity(
    doc,
    reportCard.student,
    originX,
    originY + REPORT_CARD_IDENTITY_OFFSET,
  );

  const tableRows: TableCell[][] = [
    [
      { text: "MATIÈRES", width: subjectWidth, isBold: true },
      { text: "COEFF", width: coefficientWidth, isBold: true },
      { text: "NOTES", width: gradeWidth, isBold: true },
    ],
    ...reportCard.rows.map((row): TableCell[] => [
      { text: row.subjectName, width: subjectWidth, align: "left" },
      { text: formatNumber(row.coefficient), width: coefficientWidth },
      { text: formatGrade(row.weightedGrade), width: gradeWidth },
    ]),
    [
      { text: "TOTAL", width: subjectWidth, isBold: true },
      {
        text:
          reportCard.summary.average === null
            ? EMPTY_CELL_TEXT
            : formatNumber(reportCard.summary.totalCoefficients),
        width: coefficientWidth,
      },
      { text: formatSummaryTotal(reportCard.summary), width: gradeWidth },
    ],
    [
      {
        label: "MOYENNE:",
        text: formatAverage(reportCard.summary.average),
        width: averageWidth,
      },
      {
        label: "RANG:",
        text: formatRank(reportCard.rank),
        width: reportCardWidth - averageWidth,
      },
    ],
  ];

  drawTableRows(doc, tableRows, originX, tableTop, rowHeight);
  drawSignatures(doc, originX, reportCardWidth);
};

const drawTranscript = (doc: PdfDocument, transcript: AnnualTranscript): void => {
  const pageContentWidth = doc.page.width - 2 * PAGE_MARGIN;
  const tableTop = PAGE_MARGIN + TRANSCRIPT_TABLE_OFFSET;
  const tableBottomLimit =
    getSignatureLabelY(doc) -
    TABLE_TO_SIGNATURE_GAP -
    TRANSCRIPT_SUMMARY_HEIGHT;
  const rowCount = transcript.rows.length + 3;
  const rowHeight = computeRowHeight(tableTop, tableBottomLimit, rowCount);

  const subjectWidth = pageContentWidth * TRANSCRIPT_SUBJECT_WIDTH_RATIO;
  const coefficientWidth =
    pageContentWidth * TRANSCRIPT_COEFFICIENT_WIDTH_RATIO;
  const examWidth =
    (pageContentWidth - subjectWidth - coefficientWidth) /
    EXAM_DEFINITIONS.length;

  drawLetterhead(doc, PAGE_MARGIN, PAGE_MARGIN);

  doc
    .font(FONT_BOLD)
    .fontSize(TITLE_FONT_SIZE + 1)
    .text(
      `BULLETIN DE NOTES ${getClassTitle(transcript.classGroup)}`,
      PAGE_MARGIN + TRANSCRIPT_TITLE_LEFT_INSET,
      PAGE_MARGIN + TRANSCRIPT_TITLE_OFFSET,
      {
        width: pageContentWidth - TRANSCRIPT_TITLE_LEFT_INSET,
        align: "center",
        lineBreak: false,
      },
    )
    .text(
      `RESULTAT DES EXAMENS DE L’ANNEE ACADEMIQUE ${formatAcademicYear(transcript.academicYear)}`,
      PAGE_MARGIN + TRANSCRIPT_TITLE_LEFT_INSET,
      PAGE_MARGIN + TRANSCRIPT_TITLE_OFFSET + 16,
      {
        width: pageContentWidth - TRANSCRIPT_TITLE_LEFT_INSET,
        align: "center",
        lineBreak: false,
      },
    );

  drawIdentity(
    doc,
    transcript.student,
    PAGE_MARGIN,
    PAGE_MARGIN + TRANSCRIPT_IDENTITY_OFFSET,
  );

  const tableRows: TableCell[][] = [
    [
      { text: "MATIÈRES", width: subjectWidth, isBold: true },
      { text: "COEFF", width: coefficientWidth, isBold: true },
      ...EXAM_DEFINITIONS.map(
        (exam): TableCell => ({
          text: getExamShortTitle(exam),
          width: examWidth,
          isBold: true,
        }),
      ),
    ],
    ...transcript.rows.map((row): TableCell[] => [
      { text: row.subjectName, width: subjectWidth, align: "left" },
      { text: formatNumber(row.coefficient), width: coefficientWidth },
      ...EXAM_DEFINITIONS.map(
        ({ gradeField }): TableCell => ({
          text: formatGrade(row.grades[gradeField]),
          width: examWidth,
        }),
      ),
    ]),
    [
      { text: "TOTAL", width: subjectWidth, isBold: true },
      {
        text: formatNumber(transcript.totalCoefficients),
        width: coefficientWidth,
      },
      ...EXAM_DEFINITIONS.map(
        ({ gradeField }): TableCell => ({
          text: formatSummaryTotal(transcript.columnSummaries[gradeField]),
          width: examWidth,
        }),
      ),
    ],
    [
      {
        text: "MOYENNE",
        width: subjectWidth + coefficientWidth,
        isBold: true,
      },
      ...EXAM_DEFINITIONS.map(
        ({ gradeField }): TableCell => ({
          text:
            transcript.columnSummaries[gradeField].average === null
              ? EMPTY_CELL_TEXT
              : formatAverage(transcript.columnSummaries[gradeField].average),
          width: examWidth,
        }),
      ),
    ],
  ];

  drawTableRows(doc, tableRows, PAGE_MARGIN, tableTop, rowHeight);

  const summaryY = tableTop + rowCount * rowHeight + TRANSCRIPT_SUMMARY_GAP;
  drawLabelledText(
    doc,
    "Moyenne générale:",
    formatAverage(transcript.overallAverage),
    PAGE_MARGIN,
    summaryY,
    IDENTITY_FONT_SIZE,
  );
  drawLabelledText(
    doc,
    "Décision :",
    DECISION_TEXTS[transcript.decision] ?? EMPTY_CELL_TEXT,
    PAGE_MARGIN,
    summaryY + IDENTITY_LINE_HEIGHT,
    IDENTITY_FONT_SIZE,
  );

  drawSignatures(doc, PAGE_MARGIN, pageContentWidth);
};

export const pdfService = {
  buildExamReportCardsPdf: ({
    classGroup,
    exam,
    reportCards,
  }: ExamReportCardsDocument): Promise<Buffer> =>
    createPdfBuffer((doc) => {
      const reportCardWidth =
        (doc.page.width - 2 * PAGE_MARGIN - REPORT_CARD_GAP) /
        REPORT_CARDS_PER_PAGE;

      reportCards.forEach((reportCard, reportCardIndex) => {
        const positionInPage = reportCardIndex % REPORT_CARDS_PER_PAGE;
        if (reportCardIndex > 0 && positionInPage === 0) {
          doc.addPage();
        }
        const originX =
          PAGE_MARGIN + positionInPage * (reportCardWidth + REPORT_CARD_GAP);
        drawExamReportCard(
          doc,
          reportCard,
          classGroup,
          exam,
          originX,
          reportCardWidth,
        );
      });
    }),

  buildAnnualTranscriptsPdf: (
    transcripts: AnnualTranscript[],
  ): Promise<Buffer> =>
    createPdfBuffer((doc) => {
      transcripts.forEach((transcript, transcriptIndex) => {
        if (transcriptIndex > 0) {
          doc.addPage();
        }
        drawTranscript(doc, transcript);
      });
    }),
};
