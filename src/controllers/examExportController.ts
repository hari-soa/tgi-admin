import { Request, Response } from "express";
import { examExportService } from "../services/examExportService";
import { catchAsync } from "../utils/catchAsync";
import { ClassGroupParams, ExamPreviewQuery } from "../dtos/examExportDto";

export const examExportController = {
  listResultExports: catchAsync(
    async (_req: Request, res: Response): Promise<void> => {
      const classes = await examExportService.getClassOverviews();
      res.status(200).json({
        status: "success",
        results: classes.length,
        data: { classes },
      });
    },
  ),

  previewClassExamReportCards: catchAsync(
    async (
      req: Request<ClassGroupParams, unknown, unknown, ExamPreviewQuery>,
      res: Response,
    ): Promise<void> => {
      const document = await examExportService.previewExamReportCards(
        req.params.classGroup,
        req.query.term,
        req.query.examType,
      );
      res.status(200).json({
        status: "success",
        message: "Report cards PDF generated successfully",
        data: document,
      });
    },
  ),

  previewClassAnnualTranscripts: catchAsync(
    async (
      req: Request<ClassGroupParams>,
      res: Response,
    ): Promise<void> => {
      const document = await examExportService.previewAnnualTranscripts(
        req.params.classGroup,
      );
      res.status(200).json({
        status: "success",
        message: "Annual transcripts PDF generated successfully",
        data: document,
      });
    },
  ),

  archiveClassAcademicYear: catchAsync(
    async (
      req: Request<ClassGroupParams>,
      res: Response,
    ): Promise<void> => {
      const archive = await examExportService.archiveAcademicYear(
        req.params.classGroup,
      );
      res.status(200).json({
        status: "success",
        message: "Academic year archived, the exports start again from zero",
        data: { archive },
      });
    },
  ),
};
