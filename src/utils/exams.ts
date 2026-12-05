import { ExamKey } from "../models/examExportModel";
import { ExamType } from "../models/gradeModel";
import { SubjectGradeField } from "../models/resultModel";
import { AppError } from "./AppError";

export interface ExamDefinition extends ExamKey {
  gradeField: SubjectGradeField;
  romanNumeral: string;
}

export const EXAM_DEFINITIONS: ExamDefinition[] = [
  {
    term: "FIRST_TRIMESTER",
    examType: "SEMI_TRIMESTER",
    gradeField: "term1SemiTrimesterGrade",
    romanNumeral: "I",
  },
  {
    term: "FIRST_TRIMESTER",
    examType: "TRIMESTER",
    gradeField: "term1TrimesterGrade",
    romanNumeral: "I",
  },
  {
    term: "SECOND_TRIMESTER",
    examType: "SEMI_TRIMESTER",
    gradeField: "term2SemiTrimesterGrade",
    romanNumeral: "II",
  },
  {
    term: "SECOND_TRIMESTER",
    examType: "TRIMESTER",
    gradeField: "term2TrimesterGrade",
    romanNumeral: "II",
  },
  {
    term: "THIRD_TRIMESTER",
    examType: "SEMI_TRIMESTER",
    gradeField: "term3SemiTrimesterGrade",
    romanNumeral: "III",
  },
  {
    term: "THIRD_TRIMESTER",
    examType: "TRIMESTER",
    gradeField: "term3TrimesterGrade",
    romanNumeral: "III",
  },
];

export const GRADE_FIELDS: SubjectGradeField[] = EXAM_DEFINITIONS.map(
  (definition) => definition.gradeField,
);

const EXAM_TYPE_TITLES: Record<ExamType, string> = {
  SEMI_TRIMESTER: "SEMI-TRIMESTRIEL",
  TRIMESTER: "TRIMESTRIEL",
};

const EXAM_TYPE_SHORT_TITLES: Record<ExamType, string> = {
  SEMI_TRIMESTER: "SEMI-TRIM",
  TRIMESTER: "TRIM",
};

export const getExamDefinition = (
  term: string,
  examType: string,
): ExamDefinition => {
  const definition = EXAM_DEFINITIONS.find(
    (candidate) =>
      candidate.term === term && candidate.examType === examType,
  );
  if (!definition) {
    throw new AppError(`Unknown exam: ${term} / ${examType}`, 400);
  }
  return definition;
};

export const getExamTitle = (exam: ExamKey): string => {
  const definition = getExamDefinition(exam.term, exam.examType);
  return `${EXAM_TYPE_TITLES[definition.examType]} ${definition.romanNumeral}`;
};

export const getExamShortTitle = (exam: ExamKey): string => {
  const definition = getExamDefinition(exam.term, exam.examType);
  return `${EXAM_TYPE_SHORT_TITLES[definition.examType]} ${definition.romanNumeral}`;
};
