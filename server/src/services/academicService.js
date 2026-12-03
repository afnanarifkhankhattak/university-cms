import mongoose from 'mongoose';
import { Department } from '../models/Department.js';
import { Program } from '../models/Program.js';
import { Semester } from '../models/Semester.js';
import { Student } from '../models/Student.js';
import { ApiError } from '../utils/ApiError.js';

const ensureValidObjectId = (id, label = 'Resource') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID format.`, 'INVALID_ID');
  }
};

export const listDepartments = async () => {
  return Department.find().sort({ code: 1 }).lean();
};

export const createDepartment = async (payload) => {
  try {
    return await Department.create(payload);
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'A department with that code or name already exists.', 'DUPLICATE_DEPARTMENT');
    }
    throw err;
  }
};

export const updateDepartment = async (id, payload) => {
  ensureValidObjectId(id, 'department');
  const updated = await Department.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) {
    throw new ApiError(404, 'Department not found.', 'NOT_FOUND');
  }
  return updated;
};

export const listPrograms = async () => {
  return Program.find()
    .populate('departmentId', 'code name')
    .sort({ code: 1 })
    .lean();
};

export const createProgram = async (payload) => {
  ensureValidObjectId(payload.departmentId, 'department');
  const dept = await Department.findById(payload.departmentId).lean();
  if (!dept) {
    throw new ApiError(404, 'Referenced department does not exist.', 'DEPARTMENT_NOT_FOUND');
  }
  try {
    const created = await Program.create(payload);
    return Program.findById(created._id).populate('departmentId', 'code name').lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'A program with that code already exists.', 'DUPLICATE_PROGRAM');
    }
    throw err;
  }
};

export const updateProgram = async (id, payload) => {
  ensureValidObjectId(id, 'program');
  if (payload.departmentId) {
    ensureValidObjectId(payload.departmentId, 'department');
    const dept = await Department.findById(payload.departmentId).lean();
    if (!dept) {
      throw new ApiError(404, 'Referenced department does not exist.', 'DEPARTMENT_NOT_FOUND');
    }
  }
  const updated = await Program.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  })
    .populate('departmentId', 'code name')
    .lean();
  if (!updated) {
    throw new ApiError(404, 'Program not found.', 'NOT_FOUND');
  }
  return updated;
};

export const listSemesters = async () => {
  return Semester.find().sort({ startDate: -1 }).lean();
};

export const createSemester = async (payload) => {
  const session = await mongoose.startSession();
  try {
    let createdDoc;
    await session.withTransaction(async () => {
      if (payload.isCurrent) {
        await Semester.updateMany({ isCurrent: true }, { $set: { isCurrent: false } }, { session });
      }
      const [doc] = await Semester.create([payload], { session });
      createdDoc = doc;
    });
    return createdDoc;
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Semester code already exists or duplicate active semester.', 'DUPLICATE_SEMESTER');
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

export const updateSemester = async (id, payload) => {
  ensureValidObjectId(id, 'semester');
  const existing = await Semester.findById(id).lean();
  if (!existing) {
    throw new ApiError(404, 'Semester not found.', 'NOT_FOUND');
  }

  const nextStart = payload.startDate ? new Date(payload.startDate) : new Date(existing.startDate);
  const nextEnd = payload.endDate ? new Date(payload.endDate) : new Date(existing.endDate);
  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'End date must be after start date.', 'INVALID_DATE_RANGE');
  }

  const session = await mongoose.startSession();
  try {
    let updatedDoc;
    await session.withTransaction(async () => {
      if (payload.isCurrent === true) {
        await Semester.updateMany(
          { _id: { $ne: id }, isCurrent: true },
          { $set: { isCurrent: false } },
          { session }
        );
      }
      updatedDoc = await Semester.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true,
        session,
      }).lean();
    });
    return updatedDoc;
  } finally {
    await session.endSession();
  }
};

export const getMyStudentProfile = async (studentId) => {
  if (!studentId) {
    throw new ApiError(404, 'Student profile not found for this account.', 'STUDENT_PROFILE_MISSING');
  }
  const student = await Student.findById(studentId)
    .populate('departmentId', 'code name')
    .populate('programId', 'code name degreeLevel')
    .populate('currentSemesterId', 'name code isCurrent')
    .lean();
  if (!student) {
    throw new ApiError(404, 'Student record not found.', 'NOT_FOUND');
  }
  return student;
};

export const updateMyStudentProfile = async (studentId, updates) => {
  if (!studentId) {
    throw new ApiError(404, 'Student profile not found for this account.', 'STUDENT_PROFILE_MISSING');
  }

  const allowedUpdates = {};
  if (updates.phone !== undefined) allowedUpdates.phone = updates.phone;
  if (updates.address !== undefined) allowedUpdates.address = updates.address;
  if (updates.emergencyContact !== undefined) {
    allowedUpdates.emergencyContact = updates.emergencyContact;
  }

  const updated = await Student.findByIdAndUpdate(studentId, allowedUpdates, {
    new: true,
    runValidators: true,
  })
    .populate('departmentId', 'code name')
    .populate('programId', 'code name degreeLevel')
    .populate('currentSemesterId', 'name code isCurrent')
    .lean();

  if (!updated) {
    throw new ApiError(404, 'Student record not found.', 'NOT_FOUND');
  }
  return updated;
};