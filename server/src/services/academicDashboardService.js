import { Student } from '../models/Student.js';
import { Course } from '../models/Course.js';
import { CourseSection } from '../models/CourseSection.js';
import { Enrollment } from '../models/Enrollment.js';
import { Result } from '../models/Result.js';
import { Fee } from '../models/Fee.js';
import { PaymentRecord } from '../models/PaymentRecord.js';
import { Notification } from '../models/Notification.js';

export const getAcademicDashboardData = async () => {
  const [students, courses, sections, enrollments, results, fees, pendingPayments] =
    await Promise.all([
      Student.find().populate('departmentId', 'code name').lean(),
      Course.find().lean(),
      CourseSection.find().lean(),
      Enrollment.find().lean(),
      Result.find().lean(),
      Fee.find().lean(),
      PaymentRecord.countDocuments({ verificationStatus: 'PENDING_VERIFICATION' }),
    ]);

  const totalBilledPKR = fees.reduce((s, f) => s + (f.totalAmount || 0), 0);
  const totalCollectedPKR = fees.reduce((s, f) => s + (f.paidAmount || 0), 0);
  const totalOutstandingPKR = fees.reduce((s, f) => s + (f.balanceAmount || 0), 0);

  const deptMap = new Map();
  for (const st of students) {
    const code = st.departmentId?.code || 'UNASSIGNED';
    deptMap.set(code, (deptMap.get(code) || 0) + 1);
  }

  const studentsByDepartmentChart = Array.from(deptMap.entries()).map(([department, count]) => ({
    department,
    students: count,
  }));

  return {
    metrics: {
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.academicStatus === 'ACTIVE').length,
      totalCourses: courses.length,
      totalSections: sections.length,
      pendingEnrollments: enrollments.filter((e) => e.status === 'PENDING').length,
      enrolledCount: enrollments.filter((e) => e.status === 'ENROLLED').length,
      publishedResults: results.filter((r) => r.isPublished).length,
      pendingFeeVerifications: pendingPayments,
      totalBilledPKR,
      totalCollectedPKR,
      totalOutstandingPKR,
    },
    studentsByDepartmentChart,
  };
};

export const getAcademicReportsData = async () => {
  const [students, enrollments, fees] = await Promise.all([
    Student.find()
      .populate('userId', 'fullName email')
      .populate('departmentId', 'code name')
      .populate('programId', 'code name')
      .lean(),
    Enrollment.find()
      .populate('courseId', 'courseCode title')
      .populate({
        path: 'studentId',
        select: 'registrationNumber userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .lean(),
    Fee.find()
      .populate({
        path: 'studentId',
        select: 'registrationNumber userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .lean(),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    studentsReport: students,
    enrollmentsReport: enrollments,
    feesReport: fees,
  };
};

export const getStudentDashboardOverview = async (studentId, userId) => {
  if (!studentId) {
    return {
      enrollmentsCount: 0,
      publishedResultsCount: 0,
      outstandingBalancePKR: 0,
      recentNotifications: [],
    };
  }

  const [enrollments, results, fees, notifications] = await Promise.all([
    Enrollment.find({ studentId }).populate('courseId', 'courseCode title creditHours').lean(),
    Result.find({ studentId, isPublished: true }).lean(),
    Fee.find({ studentId }).lean(),
    Notification.find({ recipientUserId: userId }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const outstandingBalancePKR = fees.reduce((sum, f) => sum + (f.balanceAmount || 0), 0);

  return {
    enrollmentsCount: enrollments.filter((e) => e.status === 'ENROLLED').length,
    pendingEnrollmentsCount: enrollments.filter((e) => e.status === 'PENDING').length,
    publishedResultsCount: results.length,
    outstandingBalancePKR,
    recentNotifications: notifications,
  };
};