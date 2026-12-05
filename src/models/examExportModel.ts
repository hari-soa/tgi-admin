import { ExamType, Term } from "./gradeModel";
import { AnnualResult, SubjectGradeField } from "./resultModel";

export type ExportableClassGroup = "SECONDE" | "PREMIERE" | "TERMINALE";

export interface ExamKey {
  term: Term;
  examType: ExamType;
}

export interface ExamAvailability extends ExamKey {
  subjectCount: number;
}

export interface ClassExportOverview {
  classGroup: ExportableClassGroup;
  academicYear: string;
  studentCount: number;
  exams: ExamAvailability[];
  currentExam: ExamKey | null;
  annualTranscriptAvailable: boolean;
}

export interface CoveredSubject {
  subjectId: string;
  subjectName: string;
  coefficient: number;
}

export interface ValidatedExamSubject extends CoveredSubject, ExamKey {}

export interface RosterStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  classRollNumber: number;
}

export interface GradedEntry {
  coefficient: number;
  weightedGrade: number | null;
}

export interface GradeSummary {
  totalGrade: number;
  totalCoefficients: number;
  average: number | null;
}

export interface ExamGradeRow extends GradedEntry {
  subjectName: string;
}

export interface ExamReportCard {
  student: RosterStudent;
  rows: ExamGradeRow[];
  summary: GradeSummary;
  rank: number | null;
}

export interface TranscriptRow {
  subjectName: string;
  coefficient: number;
  grades: Record<SubjectGradeField, number | null>;
}

export interface AnnualTranscript {
  student: RosterStudent;
  classGroup: string;
  academicYear: string;
  rows: TranscriptRow[];
  totalCoefficients: number;
  columnSummaries: Record<SubjectGradeField, GradeSummary>;
  overallAverage: number | null;
  decision: string;
}

export interface ExamReportCardsDocument {
  classGroup: string;
  exam: ExamKey;
  reportCards: ExamReportCard[];
}

export interface ClassExportContext {
  academicYear: string;
  examSubjects: ValidatedExamSubject[];
  exams: ExamAvailability[];
  roster: RosterStudent[];
  results: AnnualResult[];
}

export interface GeneratedPdf {
  fileName: string;
  pdfBase64: string;
  documentCount: number;
}

export interface ArchivedAcademicYear {
  classGroup: ExportableClassGroup;
  closedAcademicYear: string;
  newAcademicYear: string;
}
