import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { CourseSection } from '../models/CourseSection.js';
import { Enrollment } from '../models/Enrollment.js';
import { Department } from '../models/Department.js';
import { Program } from '../models/Program.js';
import { Student } from '../models/Student.js';
import { Notification } from '../models/Notification.js';
import { resolveActiveSemesterId } from './hostelService.js';
import { ApiError } from '../utils/ApiError.js';

const ensureObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`, 'INVALID_ID');
  }
};

export const listCourses = async ({ departmentId = '', search = '' } = {}) => {
  const filter = {};
  if (departmentId) {
    ensureObjectId(departmentId, 'department');
    filter.departmentId = departmentId;
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ courseCode: regex }, { title: regex }];
  }

  return Course.find(filter)
    .populate('departmentId', 'code name')
    .populate('programIds', 'code name')
    .populate('prerequisiteCourseIds', 'courseCode title')
    .sort({ courseCode: 1 })
    .lean();
};

export const createCourse = async (payload) => {
  ensureObjectId(payload.departmentId, 'department');
  const dept = await Department.findById(payload.departmentId).lean();
  if (!dept) throw new ApiError(404, 'Department not found.', 'DEPARTMENT_NOT_FOUND');

  for (const pid of payload.programIds || []) {
    ensureObjectId(pid, 'program');
    const prog = await Program.findById(pid).lean();
    if (!prog) throw new ApiError(404, 'Assigned program not found.', 'PROGRAM_NOT_FOUND');
  }

  for (const prereqId of payload.prerequisiteCourseIds || []) {
    ensureObjectId(prereqId, 'prerequisite course');
    const pre = await Course.findById(prereqId).lean();
    if (!pre) throw new ApiError(404, 'Prerequisite course not found.', 'PREREQUISITE_NOT_FOUND');
  }

  try {
    const created = await Course.create(payload);
    return Course.findById(created._id)
      .populate('departmentId', 'code name')
      .populate('programIds', 'code name')
      .populate('prerequisiteCourseIds', 'courseCode title')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Course code already exists.', 'DUPLICATE_COURSE');
    }
    throw err;
  }
};

export const updateCourse = async (id, payload) => {
  ensureObjectId(id, 'course');
  const updated = await Course.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  })
    .populate('departmentId', 'code name')
    .populate('programIds', 'code name')
    .populate('prerequisiteCourseIds', 'courseCode title')
    .lean();

  if (!updated) throw new ApiError(404, 'Course not found.', 'NOT_FOUND');
  return updated;
};

export const listCourseSections = async ({ semesterId = '', courseId = '' } = {}) => {
  const filter = {};
  if (semesterId) {
    ensureObjectId(semesterId, 'semester');
    filter.semesterId = semesterId;
  }
  if (courseId) {
    ensureObjectId(courseId, 'course');
    filter.courseId = courseId;
  }

  const sections = await CourseSection.find(filter)
    .populate({
      path: 'courseId',
      select: 'courseCode title creditHours prerequisiteCourseIds programIds',
      populate: { path: 'prerequisiteCourseIds', select: 'courseCode title' },
    })
    .populate('semesterId', 'name code enrollmentOpen')
    .sort({ sectionCode: 1 })
    .lean();

  return sections.map((sec) => ({
    ...sec,
    availableSeats: Math.max(0, sec.maxCapacity - sec.enrolledCount),
  }));
};

export const createCourseSection = async (payload) => {
  ensureObjectId(payload.courseId, 'course');
  const course = await Course.findById(payload.courseId).lean();
  if (!course) throw new ApiError(404, 'Course not found.', 'COURSE_NOT_FOUND');

  const semesterId = await resolveActiveSemesterId(payload.semesterId);

  try {
    const created = await CourseSection.create({
      ...payload,
      semesterId,
      enrolledCount: 0,
    });

    const populated = await CourseSection.findById(created._id)
      .populate('courseId', 'courseCode title creditHours')
      .populate('semesterId', 'name code')
      .lean();

    return {
      ...populated,
      availableSeats: Math.max(0, populated.maxCapacity - populated.enrolledCount),
    };
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'This section already exists for the selected course and semester.',
        'DUPLICATE_SECTION'
      );
    }
    throw err;
  }
};

export const submitEnrollmentRequest = async (studentId, { courseSectionId }) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  ensureObjectId(courseSectionId, 'course section');

  const section = await CourseSection.findById(courseSectionId)
    .populate('courseId', 'prerequisiteCourseIds title courseCode')
    .populate('semesterId', 'enrollmentOpen name')
    .lean();

  if (!section) throw new ApiError(404, 'Course section not found.', 'SECTION_NOT_FOUND');
  if (!section.isOpen) {
    throw new ApiError(400, 'This course section is currently closed for enrollment.', 'SECTION_CLOSED');
  }
  if (section.enrolledCount >= section.maxCapacity) {
    throw new ApiError(409, 'This course section has reached full capacity.', 'SECTION_FULL');
  }

  // Check prerequisites against completed or currently enrolled courses
  const prereqIds = (section.courseId?.prerequisiteCourseIds || []).map((p) => p.toString());
  if (prereqIds.length > 0) {
    const completedOrEnrolled = await Enrollment.find({
      studentId,
      courseId: { $in: prereqIds },
      status: { $in: ['ENROLLED', 'COMPLETED'] },
    }).lean();
    const satisfiedSet = new Set(completedOrEnrolled.map((e) => e.courseId.toString()));
    const missingPrereqs = prereqIds.filter((id) => !satisfiedSet.has(id));
    if (missingPrereqs.length > 0) {
      throw new ApiError(
        400,
        'Prerequisite course requirement not met for this course.',
        'PREREQUISITE_NOT_MET'
      );
    }
  }

  try {
    const enrollment = await Enrollment.create({
      studentId,
      courseSectionId: section._id,
      courseId: section.courseId._id,
      semesterId: section.semesterId._id,
      status: 'PENDING',
    });

    return Enrollment.findById(enrollment._id)
      .populate('courseId', 'courseCode title creditHours')
      .populate('courseSectionId', 'sectionCode schedule')
      .populate('semesterId', 'name code')
      .lean();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        'You already have a pending or active enrollment in this section.',
        'DUPLICATE_ENROLLMENT'
      );
    }
    throw err;
  }
};

export const listMyEnrollments = async (studentId) => {
  if (!studentId) return [];
  return Enrollment.find({ studentId })
    .populate('courseId', 'courseCode title creditHours')
    .populate('courseSectionId', 'sectionCode schedule roomLocation instructorName')
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const listAllEnrollments = async ({ status = '' } = {}) => {
  const filter = {};
  if (status) filter.status = status;

  return Enrollment.find(filter)
    .populate({
      path: 'studentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate('courseId', 'courseCode title creditHours')
    .populate('courseSectionId', 'sectionCode maxCapacity enrolledCount')
    .populate('semesterId', 'name code')
    .sort({ createdAt: -1 })
    .lean();
};

export const reviewEnrollmentTransactional = async (
  enrollmentId,
  adminUserId,
  { decision, remarks }
) => {
  ensureObjectId(enrollmentId, 'enrollment');
  const session = await mongoose.startSession();

  try {
    let resultDoc;
    await session.withTransaction(async () => {
      const enrollment = await Enrollment.findById(enrollmentId).session(session);
      if (!enrollment) throw new ApiError(404, 'Enrollment request not found.', 'NOT_FOUND');
      if (enrollment.status !== 'PENDING') {
        throw new ApiError(400, 'Enrollment has already been reviewed.', 'ALREADY_REVIEWED');
      }

      const student = await Student.findById(enrollment.studentId).session(session);

      if (decision === 'ENROLLED') {
        const updatedSection = await CourseSection.findOneAndUpdate(
          {
            _id: enrollment.courseSectionId,
            isOpen: true,
            $expr: { $lt: ['$enrolledCount', '$maxCapacity'] },
          },
          { $inc: { enrolledCount: 1 } },
          { new: true, session }
        );

        if (!updatedSection) {
          throw new ApiError(
            409,
            'Course section is full or closed; cannot approve enrollment.',
            'SECTION_CAPACITY_EXCEEDED'
          );
        }
      }

      enrollment.status = decision;
      enrollment.reviewedBy = adminUserId;
      enrollment.reviewedAt = new Date();
      enrollment.remarks = remarks || '';
      await enrollment.save({ session });

      if (student?.userId) {
        await Notification.create(
          [
            {
              recipientUserId: student.userId,
              senderUserId: adminUserId,
              module: 'ACADEMIC',
              title: `Course Enrollment ${decision}`,
              message: `Your course enrollment request was marked ${decision}.${remarks ? ` Remarks: ${remarks}` : ''}`,
              relatedEntityType: 'Enrollment',
              relatedEntityId: enrollment._id,
            },
          ],
          { session }
        );
      }

      resultDoc = enrollment;
    });

    return resultDoc.toObject();
  } finally {
    await session.endSession();
  }
};