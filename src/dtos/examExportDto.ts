import { ExamType, Term } from "../models/gradeModel";
import { ExportableClassGroup } from "../models/examExportModel";

export type ClassGroupParams = {
  classGroup: ExportableClassGroup;
};

export type ExamPreviewQuery = {
  term?: Term;
  examType?: ExamType;
};
