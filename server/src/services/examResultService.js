import mongoose from 'mongoose';
import { Exam } from '../models/Exam.js';
import { Result } from '../models/Result.js';
import { CourseSection } from '../models/CourseSection.js';
import { Student } from '../models/Student.js';
import { Notification } from '../models/Notification.js';
import { GRADE_SCALE } from '../constants/enums.js';
import { resolveActiveSemesterId } from './hostelService.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

export const calculateLetterGrade = (obtainedMarks, totalMarks) => {
  if (!totalMarks || totalMarks <= 0) return 'N/A';
  const percent = (Number(obtainedMarks) / Number(totalMarks)) * 100;
  const matched = GRADE_SCALE.find((tier) => percent >= tier.minPercent);
  return matched ? matched.grade : 'F';
};

export const listExams = async () => {
  return Exam.find()
    .populate({
      path: 'courseSectionId',
      select: 'sectionCode courseId',
      populate: { path: 'courseId', select: 'courseCode title' },
    })
    .populate('semesterId', 'name code')
    .sort({ examDate: 1 })
    .lean();
};

export const createExam = async (userId, payload) => {
  ensureObjectId(payload.courseSectionId, 'course section');
  const section = await CourseSection.findById(payload.courseSectionId).lean();
  if (!section) throw new ApiError(404, 'Course section not found.', 'SECTION_NOT_FOUND');

  const semesterId = await resolveActiveSemesterId(payload.semesterId || section.semesterId);

  const created = await Exam.create({
    courseSectionId: section._id,
    semesterId,
    examType: payload.examType,
    title: payload.title,
    examDate: payload.examDate,
    venue: payload.venue,
    totalMarks: payload.totalMarks,
    weightagePercent: payload.weightagePercent,
    createdBy: userId,
  });

  return Exam.findById(created._id)
    .populate({
      path: 'courseSectionId',
      select: 'sectionCode courseId',
      populate: { path: 'courseId', select: 'courseCode title' },
    })
    .populate('semesterId', 'name code')
    .lean();
};

export const listResultsAdmin = async () => {
  return Result.find()
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName' },
    })
    .populate('examId', 'title examType totalMarks')
    .populate({
      path: 'courseSectionId',
      select: 'sectionCode courseId',
      populate: { path: 'courseId', select: 'courseCode title' },
    })
    .sort({ createdAt: -1 })
    .lean();
};

export const listMyPublishedResults = async (studentId) => {
  if (!studentId) return [];
  return Result.find({ studentId, isPublished: true })
    .populate('examId', 'title examType totalMarks weightagePercent examDate')
    .populate({
      path: 'courseSectionId',
      select: 'sectionCode courseId',
      populate: { path: 'courseId', select: 'courseCode title creditHours' },
    })
    .sort({ createdAt: -1 })
    .lean();
};

export const recordStudentResult = async (adminUserId, payload) => {
  ensureObjectId(payload.examId, 'exam');
  ensureObjectId(payload.studentId, 'student');

  const [exam, student] = await Promise.all([
    Exam.findById(payload.examId).lean(),
    Student.findById(payload.studentId).lean(),
  ]);

  if (!exam) throw new ApiError(404, 'Examination record not found.', 'EXAM_NOT_FOUND');
  if (!student) throw new ApiError(404, 'Student record not found.', 'STUDENT_NOT_FOUND');

  if (payload.obtainedMarks > exam.totalMarks) {
    throw new ApiError(
      400,
      `Obtained marks (${payload.obtainedMarks}) cannot exceed exam total marks (${exam.totalMarks}).`,
      'MARKS_EXCEED_TOTAL'
    );
  }

  const grade = calculateLetterGrade(payload.obtainedMarks, exam.totalMarks);

  try {
    const created = await Result.create({
      examId: exam._id,
      studentId: student._id,
      courseSectionId: exam.courseSectionId,
      obtainedMarks: payload.obtainedMarks,
      grade,
      remarks: payload.remarks || '',
      isPublished: Boolean(payload.isPublished),
      recordedBy: adminUserId,
    });

    if (payload.isPublished && student.userId) {
      await Notification.create({
        recipientUserId: student.userId,
        senderUserId: adminUserId,
        module: 'ACADEMIC',
        title: `Result Published: ${exam.title}`,
        message: `Your result for ${exam.title} (${payload.obtainedMarks}/${exam.totalMarks}, Grade: ${grade}) has been published.`,
        relatedEntityType: 'Result',
        relatedEntityId: created._id,
      });
    }

    return Result.findById(created._id)
      .populate({
        path: 'studentId',
        select: 'registrationNumber userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .populate('examId', 'title examType totalMarks')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'A result for this student and examination already exists.',
        'DUPLICATE_RESULT'
      );
    }
    throw err;
  }
};

export const updateResultByAdmin = async (resultId, adminUserId, payload) => {
  ensureObjectId(resultId, 'result');
  const result = await Result.findById(resultId);
  if (!result) throw new ApiError(404, 'Result record not found.', 'NOT_FOUND');

  const exam = await Exam.findById(result.examId).lean();
  if (!exam) throw new ApiError(404, 'Associated exam not found.', 'EXAM_NOT_FOUND');

  if (payload.obtainedMarks !== undefined) {
    if (payload.obtainedMarks > exam.totalMarks) {
      throw new ApiError(
        400,
        `Obtained marks (${payload.obtainedMarks}) cannot exceed total marks (${exam.totalMarks}).`,
        'MARKS_EXCEED_TOTAL'
      );
    }
    result.obtainedMarks = payload.obtainedMarks;
    result.grade = calculateLetterGrade(payload.obtainedMarks, exam.totalMarks);
  }

  if (payload.remarks !== undefined) result.remarks = payload.remarks;

  const wasPublished = result.isPublished;
  if (payload.isPublished !== undefined) {
    result.isPublished = payload.isPublished;
  }

  await result.save();

  if (!wasPublished && result.isPublished) {
    const student = await Student.findById(result.studentId).lean();
    if (student?.userId) {
      await Notification.create({
        recipientUserId: student.userId,
        senderUserId: adminUserId,
        module: 'ACADEMIC',
        title: `Result Published: ${exam.title}`,
        message: `Your result for ${exam.title} (${result.obtainedMarks}/${exam.totalMarks}, Grade: ${result.grade}) is now published.`,
      });
    }
  }

  return result.toObject();
};