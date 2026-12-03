import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { Department } from '../models/Department.js';
import { Program } from '../models/Program.js';
import { Semester } from '../models/Semester.js';
import { ROLES } from '../constants/roles.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

export const listStudentsAdmin = async ({
  search = '',
  departmentId = '',
  programId = '',
  academicStatus = '',
} = {}) => {
  const filter = {};
  if (departmentId) {
    ensureObjectId(departmentId, 'department');
    filter.departmentId = departmentId;
  }
  if (programId) {
    ensureObjectId(programId, 'program');
    filter.programId = programId;
  }
  if (academicStatus) {
    filter.academicStatus = academicStatus;
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.registrationNumber = regex;
  }

  const students = await Student.find(filter)
    .populate('userId', 'fullName email isActive lastLoginAt')
    .populate('departmentId', 'code name')
    .populate('programId', 'code name degreeLevel')
    .populate('currentSemesterId', 'name code isCurrent')
    .sort({ createdAt: -1 })
    .lean();

  if (!search.trim()) return students;

  const q = search.trim().toLowerCase();
  return students.filter(
    (s) =>
      s.registrationNumber?.toLowerCase().includes(q) ||
      s.userId?.fullName?.toLowerCase().includes(q) ||
      s.userId?.email?.toLowerCase().includes(q)
  );
};

export const registerStudentAtomic = async (payload) => {
  ensureObjectId(payload.departmentId, 'department');
  ensureObjectId(payload.programId, 'program');
  if (payload.currentSemesterId) {
    ensureObjectId(payload.currentSemesterId, 'semester');
  }

  const [dept, prog] = await Promise.all([
    Department.findById(payload.departmentId).lean(),
    Program.findById(payload.programId).lean(),
  ]);
  if (!dept) throw new ApiError(404, 'Department not found.', 'DEPARTMENT_NOT_FOUND');
  if (!prog) throw new ApiError(404, 'Program not found.', 'PROGRAM_NOT_FOUND');

  let semesterId = payload.currentSemesterId || null;
  if (!semesterId) {
    const currentSem = await Semester.findOne({ isCurrent: true }).lean();
    semesterId = currentSem?._id || null;
  }

  const normalizedEmail = payload.email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail }).lean();
  if (existingUser) {
    throw new ApiError(409, 'A user account with this email already exists.', 'DUPLICATE_EMAIL');
  }

  const existingReg = await Student.findOne({
    registrationNumber: payload.registrationNumber.toUpperCase().trim(),
  }).lean();
  if (existingReg) {
    throw new ApiError(
      409,
      'A student with this registration number already exists.',
      'DUPLICATE_REGISTRATION_NUMBER'
    );
  }

  const passwordHash = await bcrypt.hash(payload.password, 12);
  const session = await mongoose.startSession();

  try {
    let createdStudentId;
    await session.withTransaction(async () => {
      const [userDoc] = await User.create(
        [
          {
            email: normalizedEmail,
            passwordHash,
            fullName: payload.fullName,
            role: ROLES.STUDENT,
            isActive: true,
          },
        ],
        { session }
      );

      const [studentDoc] = await Student.create(
        [
          {
            userId: userDoc._id,
            registrationNumber: payload.registrationNumber.toUpperCase().trim(),
            departmentId: dept._id,
            programId: prog._id,
            currentSemesterId: semesterId,
            gender: payload.gender,
            phone: payload.phone || '',
            address: payload.address || '',
            academicStatus: payload.academicStatus || 'ACTIVE',
          },
        ],
        { session }
      );

      createdStudentId = studentDoc._id;
    });

    return Student.findById(createdStudentId)
      .populate('userId', 'fullName email isActive')
      .populate('departmentId', 'code name')
      .populate('programId', 'code name degreeLevel')
      .populate('currentSemesterId', 'name code isCurrent')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Duplicate student or user account.', 'DUPLICATE_STUDENT');
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

export const updateStudentByAdmin = async (studentId, payload) => {
  ensureObjectId(studentId, 'student');
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, 'Student record not found.', 'NOT_FOUND');

  if (payload.departmentId) {
    ensureObjectId(payload.departmentId, 'department');
    const d = await Department.findById(payload.departmentId).lean();
    if (!d) throw new ApiError(404, 'Department not found.', 'DEPARTMENT_NOT_FOUND');
    student.departmentId = d._id;
  }

  if (payload.programId) {
    ensureObjectId(payload.programId, 'program');
    const p = await Program.findById(payload.programId).lean();
    if (!p) throw new ApiError(404, 'Program not found.', 'PROGRAM_NOT_FOUND');
    student.programId = p._id;
  }

  if (payload.currentSemesterId !== undefined) {
    if (payload.currentSemesterId) {
      ensureObjectId(payload.currentSemesterId, 'semester');
      const s = await Semester.findById(payload.currentSemesterId).lean();
      if (!s) throw new ApiError(404, 'Semester not found.', 'SEMESTER_NOT_FOUND');
      student.currentSemesterId = s._id;
    } else {
      student.currentSemesterId = null;
    }
  }

  if (payload.phone !== undefined) student.phone = payload.phone;
  if (payload.address !== undefined) student.address = payload.address;
  if (payload.academicStatus !== undefined) student.academicStatus = payload.academicStatus;

  await student.save();

  if (payload.fullName !== undefined || payload.isActive !== undefined) {
    const userPatch = {};
    if (payload.fullName !== undefined) userPatch.fullName = payload.fullName;
    if (payload.isActive !== undefined) userPatch.isActive = payload.isActive;
    await User.findByIdAndUpdate(student.userId, { $set: userPatch });
  }

  return Student.findById(student._id)
    .populate('userId', 'fullName email isActive')
    .populate('departmentId', 'code name')
    .populate('programId', 'code name degreeLevel')
    .populate('currentSemesterId', 'name code isCurrent')
    .lean();
};