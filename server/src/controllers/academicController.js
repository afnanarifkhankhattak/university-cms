import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  createDepartment,
  createProgram,
  createSemester,
  getMyStudentProfile,
  listDepartments,
  listPrograms,
  listSemesters,
  updateDepartment,
  updateMyStudentProfile,
  updateProgram,
  updateSemester,
} from '../services/academicService.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const departments = await listDepartments();
  res.status(200).json(new ApiResponse('Departments fetched.', { departments }));
});

export const postDepartment = asyncHandler(async (req, res) => {
  const department = await createDepartment(req.body);
  res.status(201).json(new ApiResponse('Department created.', { department }));
});

export const patchDepartment = asyncHandler(async (req, res) => {
  const department = await updateDepartment(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Department updated.', { department }));
});

export const getPrograms = asyncHandler(async (req, res) => {
  const programs = await listPrograms();
  res.status(200).json(new ApiResponse('Programs fetched.', { programs }));
});

export const postProgram = asyncHandler(async (req, res) => {
  const program = await createProgram(req.body);
  res.status(201).json(new ApiResponse('Program created.', { program }));
});

export const patchProgram = asyncHandler(async (req, res) => {
  const program = await updateProgram(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Program updated.', { program }));
});

export const getSemesters = asyncHandler(async (req, res) => {
  const semesters = await listSemesters();
  res.status(200).json(new ApiResponse('Semesters fetched.', { semesters }));
});

export const postSemester = asyncHandler(async (req, res) => {
  const semester = await createSemester(req.body);
  res.status(201).json(new ApiResponse('Semester created.', { semester }));
});

export const patchSemester = asyncHandler(async (req, res) => {
  const semester = await updateSemester(req.params.id, req.body);
  res.status(200).json(new ApiResponse('Semester updated.', { semester }));
});

export const getStudentMe = asyncHandler(async (req, res) => {
  const student = await getMyStudentProfile(req.user.studentId);
  res.status(200).json(new ApiResponse('Student profile fetched.', { student }));
});

export const updateStudentMe = asyncHandler(async (req, res) => {
  const student = await updateMyStudentProfile(req.user.studentId, req.body);
  res.status(200).json(new ApiResponse('Student profile updated.', { student }));
});