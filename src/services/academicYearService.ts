import { academicYearRepository } from "../repositories/academicYearRepository";
import { getAcademicYear, getNextAcademicYear } from "../utils/academicYear";

export const academicYearService = {
  getCurrentYear: async (classGroup: string): Promise<string> =>
    (await academicYearRepository.findCurrentYear(classGroup)) ??
    getAcademicYear(),

  closeYear: async (
    classGroup: string,
    closedAcademicYear: string,
  ): Promise<string> => {
    const nextAcademicYear = getNextAcademicYear(closedAcademicYear);
    await academicYearRepository.saveCurrentYear(classGroup, nextAcademicYear);
    return nextAcademicYear;
  },
};
