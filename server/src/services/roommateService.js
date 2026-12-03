import mongoose from 'mongoose';
import { RoommatePreference } from '../models/RoommatePreference.js';
import { RoommateVote } from '../models/RoommateVote.js';
import { Student } from '../models/Student.js';
import { HostelApplication } from '../models/HostelApplication.js';
import { RoomAllocation } from '../models/RoomAllocation.js';
import { resolveActiveSemesterId } from './hostelService.js';
import { ApiError } from '../utils/ApiError.js';

const ORDER_SCALES = {
  sleep: ['EARLY_BIRD', 'MODERATE', 'NIGHT_OWL'],
  cleanliness: ['RELAXED', 'MODERATE', 'STRICT'],
  noise: ['LOW', 'MEDIUM', 'HIGH'],
  guest: ['NO_GUESTS', 'OCCASIONAL', 'OPEN'],
};

const scaledPoints = (a, b, scale, maxPts) => {
  if (a === b) return maxPts;
  const idxA = scale.indexOf(a);
  const idxB = scale.indexOf(b);
  if (idxA === -1 || idxB === -1) return 0;
  const dist = Math.abs(idxA - idxB);
  return dist === 1 ? Math.round(maxPts * 0.5) : 0;
};

export const computeRuleBasedCompatibility = (prefA, prefB) => {
  let score = 0;
  const reasons = [];

  // 1. Smoking compatibility (25 pts)
  if (prefA.smokingStatus === prefB.smokingStatus) {
    score += 25;
    reasons.push(`Matching smoking preference (${prefA.smokingStatus.replaceAll('_', ' ')})`);
  }

  // 2. Sleep schedule (25 pts)
  const sleepPts = scaledPoints(
    prefA.sleepSchedule,
    prefB.sleepSchedule,
    ORDER_SCALES.sleep,
    25
  );
  score += sleepPts;
  if (sleepPts >= 12) {
    reasons.push('Compatible sleep schedule');
  }

  // 3. Cleanliness level (20 pts)
  const cleanPts = scaledPoints(
    prefA.cleanlinessLevel,
    prefB.cleanlinessLevel,
    ORDER_SCALES.cleanliness,
    20
  );
  score += cleanPts;
  if (cleanPts >= 10) {
    reasons.push('Aligned cleanliness expectations');
  }

  // 4. Study habit (15 pts)
  let studyPts = 0;
  if (prefA.studyHabit === prefB.studyHabit) studyPts = 15;
  else if (prefA.studyHabit === 'FLEXIBLE' || prefB.studyHabit === 'FLEXIBLE') studyPts = 10;
  score += studyPts;
  if (studyPts >= 10) {
    reasons.push('Compatible study routine');
  }

  // 5. Noise tolerance (10 pts)
  const noisePts = scaledPoints(
    prefA.noiseTolerance,
    prefB.noiseTolerance,
    ORDER_SCALES.noise,
    10
  );
  score += noisePts;

  // 6. Guest preference (5 pts)
  const guestPts = scaledPoints(
    prefA.guestPreference,
    prefB.guestPreference,
    ORDER_SCALES.guest,
    5
  );
  score += guestPts;

  return {
    compatibilityScore: Math.min(100, score),
    matchingRules: reasons,
  };
};

export const getMyRoommatePreference = async (studentId, providedSemesterId) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  const semesterId = await resolveActiveSemesterId(providedSemesterId);
  const pref = await RoommatePreference.findOne({ studentId, semesterId }).lean();
  return { preference: pref, semesterId };
};

export const upsertMyRoommatePreference = async (studentId, payload) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  const semesterId = await resolveActiveSemesterId(payload.semesterId);

  const doc = await RoommatePreference.findOneAndUpdate(
    { studentId, semesterId },
    {
      $set: {
        sleepSchedule: payload.sleepSchedule,
        studyHabit: payload.studyHabit,
        cleanlinessLevel: payload.cleanlinessLevel,
        noiseTolerance: payload.noiseTolerance,
        guestPreference: payload.guestPreference,
        smokingStatus: payload.smokingStatus,
        isSeekingRoommate: payload.isSeekingRoommate,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  return doc;
};

export const getRoommateRecommendations = async ({ studentId, role }, providedSemesterId) => {
  const semesterId = await resolveActiveSemesterId(providedSemesterId);

  if (role === 'STUDENT') {
    if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
    const meStudent = await Student.findById(studentId).lean();
    const myPref = await RoommatePreference.findOne({ studentId, semesterId }).lean();
    if (!myPref) {
      throw new ApiError(
        400,
        'Please save your roommate preferences first to generate rule-based recommendations.',
        'PREFERENCES_REQUIRED'
      );
    }

    const candidates = await RoommatePreference.find({
      semesterId,
      isSeekingRoommate: true,
      studentId: { $ne: studentId },
    })
      .populate({
        path: 'studentId',
        select: 'registrationNumber gender departmentId programId userId',
        populate: [
          { path: 'userId', select: 'fullName' },
          { path: 'departmentId', select: 'code name' },
          { path: 'programId', select: 'code' },
        ],
      })
      .lean();

    const myVotes = await RoommateVote.find({
      voterStudentId: studentId,
      semesterId,
      status: 'ACTIVE',
    }).lean();
    const votedCandidateSet = new Set(myVotes.map((v) => v.candidateStudentId.toString()));

    const mutualVotes = await RoommateVote.find({
      candidateStudentId: studentId,
      voterStudentId: { $in: Array.from(votedCandidateSet) },
      semesterId,
      status: 'ACTIVE',
    }).lean();
    const mutualSet = new Set(mutualVotes.map((v) => v.voterStudentId.toString()));

    const ranked = candidates
      .filter((c) => c.studentId && (!meStudent?.gender || c.studentId.gender === meStudent.gender))
      .map((c) => {
        const { compatibilityScore, matchingRules } = computeRuleBasedCompatibility(myPref, c);
        const candIdStr = c.studentId._id.toString();
        return {
          candidateStudentId: c.studentId._id,
          fullName: c.studentId.userId?.fullName || 'Student',
          registrationNumber: c.studentId.registrationNumber,
          department: c.studentId.departmentId?.code || '—',
          program: c.studentId.programId?.code || '—',
          compatibilityScore,
          matchingRules,
          hasVoted: votedCandidateSet.has(candIdStr),
          isMutualVote: mutualSet.has(candIdStr),
          preferences: {
            sleepSchedule: c.sleepSchedule,
            studyHabit: c.studyHabit,
            cleanlinessLevel: c.cleanlinessLevel,
            smokingStatus: c.smokingStatus,
          },
        };
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    return {
      method: 'RULE_BASED_DETERMINISTIC_SCORING',
      activeVotesCount: myVotes.length,
      maxVotesAllowed: 3,
      recommendations: ranked,
    };
  }

  // HOSTEL_ADMIN view: list active votes and mutual selections
  const votes = await RoommateVote.find({ semesterId, status: 'ACTIVE' })
    .populate({
      path: 'voterStudentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName' },
    })
    .populate({
      path: 'candidateStudentId',
      select: 'registrationNumber userId',
      populate: { path: 'userId', select: 'fullName' },
    })
    .sort({ compatibilityScore: -1 })
    .lean();

  return {
    method: 'RULE_BASED_DETERMINISTIC_SCORING',
    votes,
  };
};

export const castRoommateVote = async (studentId, payload) => {
  if (!studentId) throw new ApiError(404, 'Student profile not found.', 'STUDENT_PROFILE_MISSING');
  if (!mongoose.Types.ObjectId.isValid(payload.candidateStudentId)) {
    throw new ApiError(400, 'Invalid candidate student ID.', 'INVALID_ID');
  }
  if (studentId.toString() === payload.candidateStudentId.toString()) {
    throw new ApiError(400, 'You cannot vote for yourself.', 'SELF_VOTE_NOT_ALLOWED');
  }

  const semesterId = await resolveActiveSemesterId(payload.semesterId);

  const approvedApp = await HostelApplication.findOne({
    studentId,
    semesterId,
    status: 'APPROVED',
  }).lean();
  const activeAlloc = await RoomAllocation.findOne({
    studentId,
    status: 'ACTIVE',
  }).lean();
  if (!approvedApp && !activeAlloc) {
    throw new ApiError(
      400,
      'Roommate voting is open to students with an APPROVED hostel application or active allocation.',
      'VOTING_NOT_ELIGIBLE'
    );
  }

  const existingVotesCount = await RoommateVote.countDocuments({
    voterStudentId: studentId,
    semesterId,
    status: 'ACTIVE',
  });
  if (existingVotesCount >= 3) {
    throw new ApiError(400, 'You can cast up to 3 active roommate preference votes.', 'VOTE_LIMIT_REACHED');
  }

  const myPref = await RoommatePreference.findOne({ studentId, semesterId }).lean();
  const candPref = await RoommatePreference.findOne({
    studentId: payload.candidateStudentId,
    semesterId,
  }).lean();

  const score =
    myPref && candPref ? computeRuleBasedCompatibility(myPref, candPref).compatibilityScore : 0;

  try {
    return await RoommateVote.create({
      voterStudentId: studentId,
      candidateStudentId: payload.candidateStudentId,
      semesterId,
      compatibilityScore: score,
      status: 'ACTIVE',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'You have already voted for this candidate.', 'DUPLICATE_VOTE');
    }
    throw err;
  }
};