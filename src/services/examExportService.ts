import { examExportRepository } from "../repositories/examExportRepository";
import { resultRepository } from "../repositories/resultRepository";
import {
  AnnualTranscript,
  ArchivedAcademicYear,
  ClassExportContext,
  ClassExportOverview,
  CoveredSubject,
  ExamAvailability,
  ExamGradeRow,
  ExamKey,
  ExamReportCard,
  ExportableClassGroup,
  GeneratedPdf,
  GradedEntry,
  GradeSummary,
  RosterStudent,
  ValidatedExamSubject,
} from "../models/examExportModel";
import { AnnualResult, SubjectGradeField } from "../models/resultModel";
import { Student } from "../models/studentModel";
import { AppError } from "../utils/AppError";
import {
  EXAM_DEFINITIONS,
  GRADE_FIELDS,
  getExamDefinition,
  getExamTitle,
} from "../utils/exams";
import { roundToTwoDecimals } from "../utils/math";
import { academicYearService } from "./academicYearService";
import { pdfService } from "./pdfService";

export const EXPORTABLE_CLASS_GROUPS: ExportableClassGroup[] = [
  "SECONDE",
  "PREMIERE",
  "TERMINALE",
];

const summarizeGrades = (entries: GradedEntry[]): GradeSummary => {
  const countedEntries = entries.filter(
    (entry) => entry.weightedGrade !== null,
  );
  const totalGrade = roundToTwoDecimals(
    countedEntries.reduce(
      (sum, entry) => sum + (entry.weightedGrade as number),
      0,
    ),
  );
  const totalCoefficients = countedEntries.reduce(
    (sum, entry) => sum + entry.coefficient,
    0,
  );

  return {
    totalGrade,
    totalCoefficients,
    average:
      totalCoefficients > 0
        ? roundToTwoDecimals(totalGrade / totalCoefficients)
        : null,
  };
};

const listAvailableExams = (
  examSubjects: ValidatedExamSubject[],
): ExamAvailability[] =>
  EXAM_DEFINITIONS.map(({ term, examType }) => ({
    term,
    examType,
    subjectCount: examSubjects.filter(
      (subject) => subject.term === term && subject.examType === examType,
    ).length,
  })).filter((exam) => exam.subjectCount > 0);

const listSubjectsOfExam = (
  examSubjects: ValidatedExamSubject[],
  exam: ExamKey,
): CoveredSubject[] =>
  examSubjects
    .filter(
      (subject) =>
        subject.term === exam.term && subject.examType === exam.examType,
    )
    .map(({ subjectId, subjectName, coefficient }) => ({
      subjectId,
      subjectName,
      coefficient,
    }));

const listCoveredSubjects = (
  examSubjects: ValidatedExamSubject[],
): CoveredSubject[] =>
  examSubjects.reduce<CoveredSubject[]>(
    (subjects, { subjectId, subjectName, coefficient }) =>
      subjects.some((subject) => subject.subjectId === subjectId)
        ? subjects
        : [...subjects, { subjectId, subjectName, coefficient }],
    [],
  );

const loadClassContext = async (
  classGroup: ExportableClassGroup,
): Promise<ClassExportContext> => {
  const academicYear = await academicYearService.getCurrentYear(classGroup);
  const [examSubjects, roster, results] = await Promise.all([
    examExportRepository.findValidatedExamSubjects(classGroup, academicYear),
    examExportRepository.findClassRoster(classGroup, academicYear),
    resultRepository.findByClassGroupAndYear(classGroup, academicYear),
  ]);

  return {
    academicYear,
    examSubjects,
    exams: listAvailableExams(examSubjects),
    roster,
    results,
  };
};

const assertClassHasStudents = (context: ClassExportContext): void => {
  if (context.roster.length === 0) {
    throw new AppError("This class has no student to export", 409);
  }
};

const assertAnnualTranscriptAvailable = (context: ClassExportContext): void => {
  if (context.exams.length < EXAM_DEFINITIONS.length) {
    throw new AppError(
      "The annual transcript is available once every exam has grades",
      409,
    );
  }
};

const resolveExam = (
  availableExams: ExamAvailability[],
  requestedTerm: ExamKey["term"] | undefined,
  requestedExamType: ExamKey["examType"] | undefined,
): ExamKey => {
  if ((requestedTerm === undefined) !== (requestedExamType === undefined)) {
    throw new AppError("term and examType must be given together", 400);
  }

  const exam =
    requestedTerm !== undefined
      ? availableExams.find(
          (candidate) =>
            candidate.term === requestedTerm &&
            candidate.examType === requestedExamType,
        )
      : availableExams.at(-1);

  if (!exam) {
    throw new AppError(
      "No validated grades are available for this exam yet",
      409,
    );
  }
  return { term: exam.term, examType: exam.examType };
};

const findResultOfStudent = (
  results: AnnualResult[],
  student: RosterStudent,
): AnnualResult | undefined =>
  results.find((result) => result.studentId === student.studentId);

const buildExamRows = (
  subjects: CoveredSubject[],
  result: AnnualResult | undefined,
  gradeField: SubjectGradeField,
): ExamGradeRow[] =>
  subjects.map((subject) => {
    const breakdown = result?.subjects.find(
      (item) => item.subjectId === subject.subjectId,
    );
    return {
      subjectName: subject.subjectName,
      coefficient: breakdown?.coefficient ?? subject.coefficient,
      weightedGrade: breakdown?.[gradeField] ?? null,
    };
  });

const computeRank = (
  average: number | null,
  allAverages: (number | null)[],
): number | null =>
  average === null
    ? null
    : 1 +
      allAverages.filter((other) => other !== null && other > average).length;

const buildExamReportCards = (
  context: ClassExportContext,
  exam: ExamKey,
): ExamReportCard[] => {
  const { gradeField } = getExamDefinition(exam.term, exam.examType);
  const subjects = listSubjectsOfExam(context.examSubjects, exam);

  const draftReportCards = context.roster.map((student) => {
    const rows = buildExamRows(
      subjects,
      findResultOfStudent(context.results, student),
      gradeField,
    );
    return { student, rows, summary: summarizeGrades(rows) };
  });
  const averages = draftReportCards.map((draft) => draft.summary.average);

  return draftReportCards.map((draft) => ({
    ...draft,
    rank: computeRank(draft.summary.average, averages),
  }));
};

const buildTranscript = (
  student: RosterStudent,
  classGroup: string,
  academicYear: string,
  subjects: CoveredSubject[],
  result: AnnualResult | undefined,
): AnnualTranscript => {
  const rows = subjects.map((subject) => {
    const breakdown = result?.subjects.find(
      (item) => item.subjectId === subject.subjectId,
    );
    return {
      subjectName: subject.subjectName,
      coefficient: breakdown?.coefficient ?? subject.coefficient,
      grades: Object.fromEntries(
        GRADE_FIELDS.map((field) => [field, breakdown?.[field] ?? null]),
      ) as Record<SubjectGradeField, number | null>,
    };
  });

  const columnSummaries = Object.fromEntries(
    GRADE_FIELDS.map((field) => [
      field,
      summarizeGrades(
        rows.map((row) => ({
          coefficient: row.coefficient,
          weightedGrade: row.grades[field],
        })),
      ),
    ]),
  ) as Record<SubjectGradeField, GradeSummary>;
  const hasEveryExamGraded = GRADE_FIELDS.every(
    (field) => columnSummaries[field].average !== null,
  );

  return {
    student,
    classGroup,
    academicYear,
    rows,
    totalCoefficients: rows.reduce((sum, row) => sum + row.coefficient, 0),
    columnSummaries,
    overallAverage: hasEveryExamGraded ? (result?.overallAverage ?? null) : null,
    decision: result?.decision ?? "PENDING",
  };
};

const toFileNameSegment = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .split("-")
    .filter((word) => word !== "")
    .join("-")
    .toLowerCase();

const toGeneratedPdf = (
  pdfBuffer: Buffer,
  fileNameSegments: string[],
  documentCount: number,
): GeneratedPdf => ({
  fileName: `${fileNameSegments.map(toFileNameSegment).join("_")}.pdf`,
  pdfBase64: pdfBuffer.toString("base64"),
  documentCount,
});

export const examExportService = {
  getClassOverviews: async (): Promise<ClassExportOverview[]> =>
    Promise.all(
      EXPORTABLE_CLASS_GROUPS.map(async (classGroup) => {
        const context = await loadClassContext(classGroup);
        const currentExam = context.exams.at(-1);

        return {
          classGroup,
          academicYear: context.academicYear,
          studentCount: context.roster.length,
          exams: context.exams,
          currentExam: currentExam
            ? { term: currentExam.term, examType: currentExam.examType }
            : null,
          annualTranscriptAvailable:
            context.exams.length === EXAM_DEFINITIONS.length,
        };
      }),
    ),

  previewExamReportCards: async (
    classGroup: ExportableClassGroup,
    requestedTerm: ExamKey["term"] | undefined,
    requestedExamType: ExamKey["examType"] | undefined,
  ): Promise<GeneratedPdf> => {
    const context = await loadClassContext(classGroup);
    assertClassHasStudents(context);
    const exam = resolveExam(context.exams, requestedTerm, requestedExamType);

    const reportCards = buildExamReportCards(context, exam);
    const pdfBuffer = await pdfService.buildExamReportCardsPdf({
      classGroup,
      exam,
      reportCards,
    });

    return toGeneratedPdf(
      pdfBuffer,
      ["bulletins", classGroup, getExamTitle(exam), context.academicYear],
      reportCards.length,
    );
  },

  previewAnnualTranscripts: async (
    classGroup: ExportableClassGroup,
  ): Promise<GeneratedPdf> => {
    const context = await loadClassContext(classGroup);
    assertClassHasStudents(context);
    assertAnnualTranscriptAvailable(context);

    const subjects = listCoveredSubjects(context.examSubjects);
    const transcripts = context.roster.map((student) =>
      buildTranscript(
        student,
        classGroup,
        context.academicYear,
        subjects,
        findResultOfStudent(context.results, student),
      ),
    );
    const pdfBuffer = await pdfService.buildAnnualTranscriptsPdf(transcripts);

    return toGeneratedPdf(
      pdfBuffer,
      ["releves", classGroup, context.academicYear],
      transcripts.length,
    );
  },

  archiveAcademicYear: async (
    classGroup: ExportableClassGroup,
  ): Promise<ArchivedAcademicYear> => {
    const context = await loadClassContext(classGroup);
    assertAnnualTranscriptAvailable(context);

    const pendingSessionCount =
      await examExportRepository.countPendingReviewSessions(
        classGroup,
        context.academicYear,
      );
    if (pendingSessionCount > 0) {
      throw new AppError(
        "Grade sessions of this academic year are still waiting for validation",
        409,
      );
    }

    const newAcademicYear = await academicYearService.closeYear(
      classGroup,
      context.academicYear,
    );
    return {
      classGroup,
      closedAcademicYear: context.academicYear,
      newAcademicYear,
    };
  },

  exportStudentTranscript: async (
    student: Student,
    result: AnnualResult,
  ): Promise<GeneratedPdf> => {
    const rosterStudent: RosterStudent = {
      studentId: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      classRollNumber: student.classRollNumber,
    };
    const subjects = result.subjects.map((subject) => ({
      subjectId: subject.subjectId,
      subjectName: subject.subjectName ?? "",
      coefficient: subject.coefficient,
    }));
    const transcript = buildTranscript(
      rosterStudent,
      result.classGroup,
      result.academicYear,
      subjects,
      result,
    );
    const pdfBuffer = await pdfService.buildAnnualTranscriptsPdf([transcript]);

    return toGeneratedPdf(
      pdfBuffer,
      [
        "releve",
        student.lastName,
        student.firstName,
        result.academicYear,
      ],
      1,
    );
  },
};
