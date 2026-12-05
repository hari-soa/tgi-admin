import { pool } from "../config/db";

export const academicYearRepository = {
  findCurrentYear: async (classGroup: string): Promise<string | null> => {
    const { rows } = await pool.query<{ academicYear: string }>(
      `SELECT academic_year AS "academicYear" FROM class_academic_years WHERE class_group = $1 LIMIT 1;`,
      [classGroup],
    );
    return rows[0]?.academicYear ?? null;
  },

  saveCurrentYear: async (
    classGroup: string,
    academicYear: string,
  ): Promise<void> => {
    await pool.query(
      `INSERT INTO class_academic_years (class_group, academic_year)
       VALUES ($1, $2)
       ON CONFLICT (class_group) DO UPDATE
       SET academic_year = EXCLUDED.academic_year, updated_at = CURRENT_TIMESTAMP;`,
      [classGroup, academicYear],
    );
  },
};
