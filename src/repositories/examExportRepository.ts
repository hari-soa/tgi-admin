import { pool } from "../config/db";
import { RosterStudent, ValidatedExamSubject } from "../models/examExportModel";

export const examExportRepository = {
  findValidatedExamSubjects: async (
    classGroup: string,
    academicYear: string,
  ): Promise<ValidatedExamSubject[]> => {
    const { rows } = await pool.query<ValidatedExamSubject>(
      `SELECT DISTINCT s.id AS "subjectId", s.name AS "subjectName", s.coefficient::float AS coefficient,
              gs.term, gs.exam_type AS "examType"
       FROM grade_sessions gs
       JOIN subjects s ON s.id = gs.subject_id
       WHERE gs.class_group = $1 AND gs.academic_year = $2 AND gs.status = 'VALIDATED'
       ORDER BY s.name ASC;`,
      [classGroup, academicYear],
    );
    return rows;
  },

  findClassRoster: async (
    classGroup: string,
    academicYear: string,
  ): Promise<RosterStudent[]> => {
    const { rows } = await pool.query<RosterStudent>(
      `SELECT u.id AS "studentId", u.first_name AS "firstName", u.last_name AS "lastName",
              s.class_roll_number AS "classRollNumber"
       FROM students s
       JOIN users u ON u.id = s.user_id
       WHERE s.class_group = $1
         AND (
           s.is_active = TRUE
           OR EXISTS (
             SELECT 1 FROM annual_results ar
             WHERE ar.student_id = s.user_id AND ar.academic_year = $2
           )
         )
       ORDER BY s.class_roll_number ASC, u.last_name ASC;`,
      [classGroup, academicYear],
    );
    return rows;
  },

  countPendingReviewSessions: async (
    classGroup: string,
    academicYear: string,
  ): Promise<number> => {
    const { rows } = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM grade_sessions
       WHERE class_group = $1 AND academic_year = $2 AND status = 'PENDING_REVIEW';`,
      [classGroup, academicYear],
    );
    return rows[0].total;
  },
};
