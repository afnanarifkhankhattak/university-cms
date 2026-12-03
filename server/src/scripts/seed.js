import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { Program } from '../models/Program.js';
import { Semester } from '../models/Semester.js';
import { Student } from '../models/Student.js';
import { ROLES } from '../constants/roles.js';
import mongoose from 'mongoose';

const seedDatabase = async () => {
  await connectDB();

  const defaultPasswordHash = await bcrypt.hash('CampusPass123!', 12);

  const upsertUser = async ({ email, fullName, role }) => {
    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      user = await User.create({
        email: normalizedEmail,
        fullName,
        role,
        passwordHash: defaultPasswordHash,
        isActive: true,
      });
    }
    return user;
  };

  const academicAdmin = await upsertUser({
    email: 'academic.admin@university.edu.pk',
    fullName: 'Dr. Tariq Mahmood',
    role: ROLES.ACADEMIC_ADMIN,
  });

  const hostelAdmin = await upsertUser({
    email: 'hostel.admin@university.edu.pk',
    fullName: 'Warden Kamran Siddiqui',
    role: ROLES.HOSTEL_ADMIN,
  });

  const studentUser = await upsertUser({
    email: 'student.demo@university.edu.pk',
    fullName: 'Afnan Arif',
    role: ROLES.STUDENT,
  });

  let seDept = await Department.findOne({ code: 'SE' });
  if (!seDept) {
    seDept = await Department.create({
      code: 'SE',
      name: 'Software Engineering',
      description: 'Department of Software Engineering & Computing Systems',
    });
  }

  let bsseProgram = await Program.findOne({ code: 'BSSE' });
  if (!bsseProgram) {
    bsseProgram = await Program.create({
      departmentId: seDept._id,
      code: 'BSSE',
      name: 'BS Software Engineering',
      degreeLevel: 'BS',
      totalSemesters: 8,
      totalCreditHours: 132,
    });
  }

  let currentSemester = await Semester.findOne({ code: 'FALL2026' });
  if (!currentSemester) {
    currentSemester = await Semester.create({
      name: 'Fall 2026',
      code: 'FALL2026',
      startDate: new Date('2026-09-01T00:00:00.000Z'),
      endDate: new Date('2027-01-31T00:00:00.000Z'),
      enrollmentOpen: true,
      isCurrent: true,
    });
  }

  let studentProfile = await Student.findOne({ userId: studentUser._id });
  if (!studentProfile) {
    studentProfile = await Student.create({
      userId: studentUser._id,
      registrationNumber: '4789-FOC/BSSE/F23',
      departmentId: seDept._id,
      programId: bsseProgram._id,
      currentSemesterId: currentSemester._id,
      gender: 'MALE',
      phone: '+92-300-0000000',
      address: 'Islamabad, Pakistan',
      academicStatus: 'ACTIVE',
    });
  }

  console.log('Seed completed successfully.');
  console.log('Demo Accounts (Password for all three: CampusPass123!):');
  console.log(` - ACADEMIC_ADMIN : ${academicAdmin.email}`);
  console.log(` - HOSTEL_ADMIN   : ${hostelAdmin.email}`);
  console.log(` - STUDENT        : ${studentUser.email} (${studentProfile.registrationNumber})`);

  await mongoose.connection.close();
};

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});