import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AnnouncementItem,
  AssignmentItem,
  AssignmentSubmission,
  AttendanceRecord,
  ChatbotConversation,
  ChatbotMessage,
  Course,
  Department,
  ExaminationItem,
  FacultyMember,
  FeeRecord,
  KnowledgeDocument,
  LibraryBook,
  LibraryTransaction,
  NotificationItem,
  PlacementApplication,
  PlacementOpportunity,
  ResultRecord,
  ScholarshipItem,
  ServiceRequestItem,
  StudentProfile,
  StudentResume,
  Subject,
  TimetableSlot,
} from '@/types/campus';

const DATA_DIR = path.join(process.cwd(), '.campusmate-data');
const DB_PATH = path.join(DATA_DIR, 'demo-db.json');
export const DEMO_UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export interface DemoUserAuth {
  id: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  verificationToken?: string;
  resetToken?: string;
}

export interface DemoScholarshipApplication {
  id: string;
  scholarship_id: string;
  student_id: string;
  statement: string;
  supporting_doc_url: string | null;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected';
  created_at: string;
}

export interface DemoDatabase {
  users: DemoUserAuth[];
  profiles: StudentProfile[];
  departments: Department[];
  courses: Course[];
  faculty: FacultyMember[];
  subjects: Subject[];
  enrollments: Array<{ id: string; student_id: string; subject_id: string; semester: number }>;
  attendance: AttendanceRecord[];
  timetable: TimetableSlot[];
  assignments: AssignmentItem[];
  assignment_submissions: AssignmentSubmission[];
  examinations: ExaminationItem[];
  results: ResultRecord[];
  fee_records: FeeRecord[];
  scholarships: ScholarshipItem[];
  scholarship_applications: DemoScholarshipApplication[];
  placement_opportunities: PlacementOpportunity[];
  placement_applications: PlacementApplication[];
  library_books: LibraryBook[];
  library_transactions: LibraryTransaction[];
  announcements: AnnouncementItem[];
  service_requests: ServiceRequestItem[];
  chatbot_conversations: ChatbotConversation[];
  chatbot_messages: ChatbotMessage[];
  knowledge_documents: KnowledgeDocument[];
  notifications: NotificationItem[];
  student_resumes: StudentResume[];
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function buildInitialDemoDb(): DemoDatabase {
  const deptCSE = '11111111-1111-1111-1111-111111111101';
  const deptECE = '11111111-1111-1111-1111-111111111102';
  const deptMECH = '11111111-1111-1111-1111-111111111103';
  const deptMBA = '11111111-1111-1111-1111-111111111104';

  const courseCSE = '22222222-2222-2222-2222-222222222201';
  const courseECE = '22222222-2222-2222-2222-222222222202';

  const student1Id = 'aaaa1111-1111-1111-1111-111111111101';
  const student2Id = 'aaaa1111-1111-1111-1111-111111111102';
  const facultyUserId = 'bbbb2222-2222-2222-2222-222222222201';
  const adminUserId = 'cccc3333-3333-3333-3333-333333333301';

  const fac1 = '33333333-3333-3333-3333-333333333301';
  const fac2 = '33333333-3333-3333-3333-333333333302';
  const fac3 = '33333333-3333-3333-3333-333333333303';
  const fac4 = '33333333-3333-3333-3333-333333333304';
  const fac5 = '33333333-3333-3333-3333-333333333305';

  const sub1 = '44444444-4444-4444-4444-444444444401';
  const sub2 = '44444444-4444-4444-4444-444444444402';
  const sub3 = '44444444-4444-4444-4444-444444444403';
  const sub4 = '44444444-4444-4444-4444-444444444404';
  const sub5 = '44444444-4444-4444-4444-444444444405';

  const attendance: AttendanceRecord[] = [];
  const subjectCounts: Array<{ id: string; total: number; present: number }> = [
    { id: sub1, total: 24, present: 22 }, // 91.7%
    { id: sub2, total: 22, present: 19 }, // 86.4%
    { id: sub3, total: 20, present: 14 }, // 70.0% -> Shortage warning!
    { id: sub4, total: 18, present: 15 }, // 83.3%
    { id: sub5, total: 16, present: 15 }, // 93.8%
  ];

  let attCounter = 1;
  for (const sc of subjectCounts) {
    for (let i = 0; i < sc.total; i++) {
      const date = new Date(2026, 9 + Math.floor(i / 10), (i % 25) + 1)
        .toISOString()
        .slice(0, 10);
      attendance.push({
        id: `att-${attCounter++}`,
        student_id: student1Id,
        subject_id: sc.id,
        date,
        status: i < sc.present ? 'present' : 'absent',
        remarks: i < sc.present ? null : 'Absent',
      });
    }
  }
  // Second student attendance
  attendance.push(
    {
      id: 'att-s2-1',
      student_id: student2Id,
      subject_id: sub1,
      date: '2026-11-10',
      status: 'present',
      remarks: null,
    },
    {
      id: 'att-s2-2',
      student_id: student2Id,
      subject_id: sub2,
      date: '2026-11-11',
      status: 'present',
      remarks: null,
    }
  );

  return {
    users: [
      {
        id: student1Id,
        email: 'aarav.sharma@campusmate.edu',
        passwordHash: hashPassword('Student@123'),
        emailVerified: true,
      },
      {
        id: student2Id,
        email: 'diya.patel@campusmate.edu',
        passwordHash: hashPassword('Student@123'),
        emailVerified: true,
      },
      {
        id: facultyUserId,
        email: 'sneha.sharma@campusmate.edu',
        passwordHash: hashPassword('Faculty@123'),
        emailVerified: true,
      },
      {
        id: adminUserId,
        email: 'rameshbandi656@gmail.com',
        passwordHash: hashPassword('123456789'),
        emailVerified: true,
      },
    ],
    profiles: [
      {
        id: student1Id,
        full_name: 'Aarav Sharma',
        student_id: '24CSE1042',
        email: 'aarav.sharma@campusmate.edu',
        role: 'student',
        department_id: deptCSE,
        department_name: 'Computer Science & Engineering',
        department_code: 'CSE',
        course_id: courseCSE,
        course_name: 'B.Tech Computer Science & Engineering',
        year_of_study: 3,
        semester: 5,
        phone: '+91-98450-12345',
        avatar_url: null,
        bio: 'Pre-final year CSE student focusing on distributed systems, AI engineering, and full-stack development.',
        address: 'Hostel Block C, Room 314, Shivvvv College of Engineering',
        emergency_contact: 'Rajesh Sharma (+91-98450-00001)',
        cgpa: 8.74,
        email_verified: true,
        created_at: '2024-08-01T09:00:00Z',
      },
      {
        id: student2Id,
        full_name: 'Diya Patel',
        student_id: '24ECE2018',
        email: 'diya.patel@campusmate.edu',
        role: 'student',
        department_id: deptECE,
        department_name: 'Electronics & Communication Engineering',
        department_code: 'ECE',
        course_id: courseECE,
        course_name: 'B.Tech Electronics & Communication',
        year_of_study: 3,
        semester: 5,
        phone: '+91-98450-67890',
        avatar_url: null,
        bio: 'ECE undergrad exploring embedded AI and VLSI.',
        address: 'Day Scholar, Indiranagar',
        emergency_contact: 'Kiran Patel (+91-98450-00002)',
        cgpa: 9.12,
        email_verified: true,
        created_at: '2024-08-01T09:00:00Z',
      },
      {
        id: facultyUserId,
        full_name: 'Prof. Sneha Sharma',
        student_id: 'FAC-CSE-02',
        email: 'sneha.sharma@campusmate.edu',
        role: 'faculty',
        department_id: deptCSE,
        department_name: 'Computer Science & Engineering',
        department_code: 'CSE',
        course_id: null,
        year_of_study: 0,
        semester: 0,
        phone: '+91-80-4100-1102',
        avatar_url: null,
        bio: 'Associate Professor of Machine Learning & NLP.',
        address: 'Faculty Quarters B-12',
        emergency_contact: null,
        cgpa: 0,
        email_verified: true,
        created_at: '2022-07-10T09:00:00Z',
      },
      {
        id: adminUserId,
        full_name: 'Ramesh Bandi (Admin)',
        student_id: 'ADM-001',
        email: 'rameshbandi656@gmail.com',
        role: 'admin',
        department_id: deptCSE,
        department_name: 'Administration',
        department_code: 'ADMIN',
        course_id: null,
        year_of_study: 0,
        semester: 0,
        phone: '+91-80-4100-0001',
        avatar_url: null,
        bio: 'Dean of Student Affairs & Portal Administrator.',
        address: 'Admin Block, Room 101',
        emergency_contact: null,
        cgpa: 0,
        email_verified: true,
        created_at: '2021-01-01T09:00:00Z',
      },
    ],
    departments: [
      {
        id: deptCSE,
        code: 'CSE',
        name: 'Computer Science & Engineering',
        head_name: 'Dr. Arvind Kulkarni',
        email: 'cse.hod@campusmate.edu',
        phone: '+91-80-4100-1001',
        office_location: 'Academic Block A, Floor 3',
        description: 'Focuses on AI, distributed systems, cybersecurity, and software engineering.',
      },
      {
        id: deptECE,
        code: 'ECE',
        name: 'Electronics & Communication Engineering',
        head_name: 'Dr. Meera Subramanian',
        email: 'ece.hod@campusmate.edu',
        phone: '+91-80-4100-1002',
        office_location: 'Academic Block B, Floor 2',
        description: 'Specializes in VLSI, embedded systems, IoT, and wireless networks.',
      },
      {
        id: deptMECH,
        code: 'MECH',
        name: 'Mechanical Engineering',
        head_name: 'Dr. Rajeshwar Nair',
        email: 'mech.hod@campusmate.edu',
        phone: '+91-80-4100-1003',
        office_location: 'Engineering Wing C, Floor 1',
        description: 'Covers robotics, CAD/CAM, thermodynamics, and smart manufacturing.',
      },
      {
        id: deptMBA,
        code: 'MBA',
        name: 'Management Studies',
        head_name: 'Dr. Priya Deshmukh',
        email: 'mba.hod@campusmate.edu',
        phone: '+91-80-4100-1004',
        office_location: 'Management Block D, Floor 2',
        description: 'Offers specializations in Finance, Analytics, Marketing, and HR.',
      },
    ],
    courses: [
      {
        id: courseCSE,
        department_id: deptCSE,
        code: 'BTECH-CSE',
        name: 'B.Tech Computer Science & Engineering',
        degree_type: 'B.Tech',
        duration_years: 4,
        total_semesters: 8,
      },
      {
        id: courseECE,
        department_id: deptECE,
        code: 'BTECH-ECE',
        name: 'B.Tech Electronics & Communication',
        degree_type: 'B.Tech',
        duration_years: 4,
        total_semesters: 8,
      },
    ],
    faculty: [
      {
        id: fac1,
        department_id: deptCSE,
        employee_id: 'FAC-CSE-01',
        full_name: 'Dr. Arvind Kulkarni',
        designation: 'Professor & HOD',
        official_email: 'arvind.kulkarni@campusmate.edu',
        office_hours: 'Mon–Fri, 2:00 PM – 4:00 PM',
        office_room: 'A-301',
        specialization: 'Distributed Systems & Cloud Computing',
        phone: '+91-80-4100-1101',
        is_contact_public: true,
      },
      {
        id: fac2,
        department_id: deptCSE,
        employee_id: 'FAC-CSE-02',
        full_name: 'Prof. Sneha Sharma',
        designation: 'Associate Professor',
        official_email: 'sneha.sharma@campusmate.edu',
        office_hours: 'Tue & Thu, 11:00 AM – 1:00 PM',
        office_room: 'A-308',
        specialization: 'Machine Learning & NLP',
        phone: '+91-80-4100-1102',
        is_contact_public: true,
      },
      {
        id: fac3,
        department_id: deptCSE,
        employee_id: 'FAC-CSE-03',
        full_name: 'Prof. Vikram Menon',
        designation: 'Assistant Professor',
        official_email: 'vikram.menon@campusmate.edu',
        office_hours: 'Mon & Wed, 3:00 PM – 5:00 PM',
        office_room: 'A-312',
        specialization: 'Database Systems & Web Architecture',
        phone: '+91-80-4100-1103',
        is_contact_public: true,
      },
      {
        id: fac4,
        department_id: deptECE,
        employee_id: 'FAC-ECE-01',
        full_name: 'Dr. Meera Subramanian',
        designation: 'Professor & HOD',
        official_email: 'meera.s@campusmate.edu',
        office_hours: 'Mon–Thu, 1:30 PM – 3:30 PM',
        office_room: 'B-201',
        specialization: 'VLSI Design & Low-Power Circuits',
        phone: '+91-80-4100-1201',
        is_contact_public: true,
      },
      {
        id: fac5,
        department_id: deptMECH,
        employee_id: 'FAC-MECH-01',
        full_name: 'Dr. Rajeshwar Nair',
        designation: 'Professor & HOD',
        official_email: 'rajeshwar.nair@campusmate.edu',
        office_hours: 'Wed & Fri, 10:00 AM – 12:00 PM',
        office_room: 'C-101',
        specialization: 'Robotics & Industrial Automation',
        phone: '+91-80-4100-1301',
        is_contact_public: true,
      },
    ],
    subjects: [
      {
        id: sub1,
        department_id: deptCSE,
        course_id: courseCSE,
        code: 'CS501',
        name: 'Machine Learning & Neural Networks',
        semester: 5,
        credits: 4,
        faculty_id: fac2,
        description: 'Supervised, unsupervised learning, deep neural networks, and model evaluation.',
      },
      {
        id: sub2,
        department_id: deptCSE,
        course_id: courseCSE,
        code: 'CS502',
        name: 'Database Management Systems',
        semester: 5,
        credits: 4,
        faculty_id: fac3,
        description: 'Relational algebra, SQL optimization, transactions, indexing, and NoSQL.',
      },
      {
        id: sub3,
        department_id: deptCSE,
        course_id: courseCSE,
        code: 'CS503',
        name: 'Distributed Cloud Systems',
        semester: 5,
        credits: 4,
        faculty_id: fac1,
        description: 'Consensus algorithms, microservices, containers, and fault tolerance.',
      },
      {
        id: sub4,
        department_id: deptCSE,
        course_id: courseCSE,
        code: 'CS504',
        name: 'Computer Networks & Security',
        semester: 5,
        credits: 3,
        faculty_id: fac1,
        description: 'TCP/IP stack, routing protocols, TLS cryptography, and network defense.',
      },
      {
        id: sub5,
        department_id: deptCSE,
        course_id: courseCSE,
        code: 'CS505',
        name: 'Software Engineering Lab',
        semester: 5,
        credits: 2,
        faculty_id: fac3,
        description: 'Agile architecture, automated testing, CI/CD, and system design.',
      },
    ],
    enrollments: [
      { id: 'enr-1', student_id: student1Id, subject_id: sub1, semester: 5 },
      { id: 'enr-2', student_id: student1Id, subject_id: sub2, semester: 5 },
      { id: 'enr-3', student_id: student1Id, subject_id: sub3, semester: 5 },
      { id: 'enr-4', student_id: student1Id, subject_id: sub4, semester: 5 },
      { id: 'enr-5', student_id: student1Id, subject_id: sub5, semester: 5 },
    ],
    attendance,
    timetable: [
      { id: 'tt-1', department_id: deptCSE, semester: 5, day_of_week: 1, start_time: '09:00', end_time: '10:00', subject_id: sub1, faculty_id: fac2, room_number: 'A-304', session_type: 'lecture' },
      { id: 'tt-2', department_id: deptCSE, semester: 5, day_of_week: 1, start_time: '10:15', end_time: '11:15', subject_id: sub2, faculty_id: fac3, room_number: 'A-304', session_type: 'lecture' },
      { id: 'tt-3', department_id: deptCSE, semester: 5, day_of_week: 1, start_time: '11:30', end_time: '12:30', subject_id: sub3, faculty_id: fac1, room_number: 'A-306', session_type: 'lecture' },
      { id: 'tt-4', department_id: deptCSE, semester: 5, day_of_week: 2, start_time: '09:00', end_time: '10:00', subject_id: sub4, faculty_id: fac1, room_number: 'A-302', session_type: 'lecture' },
      { id: 'tt-5', department_id: deptCSE, semester: 5, day_of_week: 2, start_time: '10:15', end_time: '12:15', subject_id: sub5, faculty_id: fac3, room_number: 'CSE Lab-2', session_type: 'lab' },
      { id: 'tt-6', department_id: deptCSE, semester: 5, day_of_week: 3, start_time: '09:00', end_time: '10:00', subject_id: sub1, faculty_id: fac2, room_number: 'A-304', session_type: 'lecture' },
      { id: 'tt-7', department_id: deptCSE, semester: 5, day_of_week: 3, start_time: '10:15', end_time: '11:15', subject_id: sub3, faculty_id: fac1, room_number: 'A-306', session_type: 'tutorial' },
      { id: 'tt-8', department_id: deptCSE, semester: 5, day_of_week: 3, start_time: '14:00', end_time: '15:00', subject_id: sub2, faculty_id: fac3, room_number: 'A-304', session_type: 'lecture' },
      { id: 'tt-9', department_id: deptCSE, semester: 5, day_of_week: 4, start_time: '09:30', end_time: '10:30', subject_id: sub4, faculty_id: fac1, room_number: 'A-302', session_type: 'lecture' },
      { id: 'tt-10', department_id: deptCSE, semester: 5, day_of_week: 4, start_time: '11:00', end_time: '13:00', subject_id: sub1, faculty_id: fac2, room_number: 'AI Lab-1', session_type: 'lab' },
      { id: 'tt-11', department_id: deptCSE, semester: 5, day_of_week: 5, start_time: '09:00', end_time: '10:00', subject_id: sub2, faculty_id: fac3, room_number: 'A-304', session_type: 'lecture' },
      { id: 'tt-12', department_id: deptCSE, semester: 5, day_of_week: 5, start_time: '10:15', end_time: '11:15', subject_id: sub3, faculty_id: fac1, room_number: 'A-306', session_type: 'lecture' },
      { id: 'tt-13', department_id: deptCSE, semester: 5, day_of_week: 6, start_time: '10:00', end_time: '11:30', subject_id: sub5, faculty_id: fac3, room_number: 'CSE Lab-1', session_type: 'tutorial' },
    ],
    assignments: [
      {
        id: 'asgn-1',
        subject_id: sub1,
        title: 'Neural Network Backpropagation & Regularization Report',
        description: 'Implement a 3-layer MLP from scratch using NumPy, compare L2 vs Dropout regularization on MNIST, and upload your PDF report + code summary.',
        due_date: '2026-12-08T23:59:00Z',
        max_marks: 25,
        attachment_url: null,
      },
      {
        id: 'asgn-2',
        subject_id: sub2,
        title: 'Query Optimization & B+ Tree Indexing Lab',
        description: 'Benchmark PostgreSQL EXPLAIN ANALYZE queries across composite indexes and submit SQL optimization findings.',
        due_date: '2026-12-10T23:59:00Z',
        max_marks: 20,
        attachment_url: null,
      },
      {
        id: 'asgn-3',
        subject_id: sub3,
        title: 'Raft Consensus State Machine Simulation',
        description: 'Design leader election and log replication failure scenarios and document consistency guarantees.',
        due_date: '2026-12-05T23:59:00Z',
        max_marks: 30,
        attachment_url: null,
      },
      {
        id: 'asgn-4',
        subject_id: sub4,
        title: 'TLS 1.3 Handshake Packet Analysis',
        description: 'Capture and annotate a TLS 1.3 handshake trace with Wireshark explaining cipher suite negotiation.',
        due_date: '2026-11-28T23:59:00Z',
        max_marks: 20,
        attachment_url: null,
      },
    ],
    assignment_submissions: [
      {
        id: 'subm-1',
        assignment_id: 'asgn-4',
        student_id: student1Id,
        file_url: '/api/files/sample-tls-report.pdf',
        file_name: '24CSE1042_TLS13_Analysis.pdf',
        notes: 'Completed all 5 packet capture annotations.',
        submitted_at: '2026-11-27T18:20:00Z',
        status: 'graded',
        marks_obtained: 19,
        feedback: 'Thorough analysis of key exchange extensions. Great work!',
      },
    ],
    examinations: [
      {
        id: 'exam-1',
        subject_id: sub1,
        exam_type: 'semester',
        title: 'End-Semester Theory Exam: Machine Learning & Neural Networks',
        exam_date: '2026-12-14',
        start_time: '09:30',
        end_time: '12:30',
        hall_number: 'Examination Hall A-1 (Seats 01–45)',
        instructions: 'Bring physical College ID and Hall Ticket. Non-programmable scientific calculators allowed.',
        hall_ticket_code: 'HT-2026-S5-24CSE1042',
        semester: 5,
      },
      {
        id: 'exam-2',
        subject_id: sub2,
        exam_type: 'semester',
        title: 'End-Semester Theory Exam: Database Management Systems',
        exam_date: '2026-12-17',
        start_time: '09:30',
        end_time: '12:30',
        hall_number: 'Examination Hall A-2 (Seats 01–45)',
        instructions: 'No mobile phones or smartwatches inside the exam hall.',
        hall_ticket_code: 'HT-2026-S5-24CSE1042',
        semester: 5,
      },
      {
        id: 'exam-3',
        subject_id: sub3,
        exam_type: 'semester',
        title: 'End-Semester Theory Exam: Distributed Cloud Systems',
        exam_date: '2026-12-21',
        start_time: '09:30',
        end_time: '12:30',
        hall_number: 'Examination Hall B-1 (Seats 15–60)',
        instructions: 'Report 20 minutes before exam start time.',
        hall_ticket_code: 'HT-2026-S5-24CSE1042',
        semester: 5,
      },
      {
        id: 'exam-4',
        subject_id: sub5,
        exam_type: 'practical',
        title: 'Software Engineering Lab Viva & Evaluation',
        exam_date: '2026-12-06',
        start_time: '10:00',
        end_time: '13:00',
        hall_number: 'CSE Lab-2',
        instructions: 'Bring signed lab observation record and project repository.',
        hall_ticket_code: 'HT-2026-S5-24CSE1042',
        semester: 5,
      },
    ],
    results: [
      { id: 'res-1', student_id: student1Id, subject_id: sub1, semester: 4, academic_year: '2025-2026', internal_marks: 28, external_marks: 61, total_marks: 89, max_marks: 100, grade: 'A+', grade_points: 9.0, status: 'published' },
      { id: 'res-2', student_id: student1Id, subject_id: sub2, semester: 4, academic_year: '2025-2026', internal_marks: 27, external_marks: 58, total_marks: 85, max_marks: 100, grade: 'A', grade_points: 8.5, status: 'published' },
      { id: 'res-3', student_id: student1Id, subject_id: sub3, semester: 4, academic_year: '2025-2026', internal_marks: 25, external_marks: 54, total_marks: 79, max_marks: 100, grade: 'B+', grade_points: 8.0, status: 'published' },
      { id: 'res-4', student_id: student1Id, subject_id: sub4, semester: 4, academic_year: '2025-2026', internal_marks: 29, external_marks: 64, total_marks: 93, max_marks: 100, grade: 'O', grade_points: 10.0, status: 'published' },
      { id: 'res-5', student_id: student1Id, subject_id: sub5, semester: 4, academic_year: '2025-2026', internal_marks: 26, external_marks: 57, total_marks: 83, max_marks: 100, grade: 'A', grade_points: 8.5, status: 'published' },
    ],
    fee_records: [
      {
        id: 'fee-1',
        student_id: student1Id,
        semester: 5,
        academic_year: '2026-2027',
        tuition_fee: 65000,
        lab_fee: 8500,
        library_fee: 2500,
        hostel_fee: 24000,
        total_amount: 100000,
        paid_amount: 76000,
        due_date: '2026-12-15',
        status: 'partial',
        payment_reference: 'UTR-20260812-8834',
        payment_method: 'NetBanking (Verified)',
        paid_at: '2026-08-12T11:30:00Z',
        receipt_number: 'RCPT-2026-5042',
      },
      {
        id: 'fee-2',
        student_id: student1Id,
        semester: 4,
        academic_year: '2025-2026',
        tuition_fee: 65000,
        lab_fee: 8000,
        library_fee: 2500,
        hostel_fee: 22000,
        total_amount: 97500,
        paid_amount: 97500,
        due_date: '2026-01-20',
        status: 'paid',
        payment_reference: 'UTR-20260114-4410',
        payment_method: 'UPI (Verified)',
        paid_at: '2026-01-14T15:10:00Z',
        receipt_number: 'RCPT-2026-4118',
      },
    ],
    scholarships: [
      {
        id: 'sch-1',
        title: 'Merit Excellence Scholarship 2026',
        provider: 'Shivvvv College Academic Trust',
        amount: '₹40,000 / Year',
        eligibility_criteria: 'CGPA >= 9.0 with zero backlogs and >= 85% attendance',
        deadline: '2026-12-30',
        category: 'Merit',
        description: 'Awarded to top-performing students across all engineering and management programs.',
        is_active: true,
      },
      {
        id: 'sch-2',
        title: 'Need-Cum-Merit Financial Aid',
        provider: 'Student Welfare Directorate',
        amount: 'Up to 50% Tuition Waiver',
        eligibility_criteria: 'Annual family income < ₹4.5 LPA and CGPA >= 7.5',
        deadline: '2026-12-28',
        category: 'Financial Aid',
        description: 'Supports deserving students with demonstrated financial need.',
        is_active: true,
      },
      {
        id: 'sch-3',
        title: 'Women in STEM Fellowship',
        provider: 'National Tech Foundation',
        amount: '₹25,000 + Mentorship',
        eligibility_criteria: 'Female B.Tech students in Semesters 3–8 with CGPA >= 8.0',
        deadline: '2027-01-15',
        category: 'STEM Diversity',
        description: 'Includes annual stipend, industry mentorship, and conference travel grant.',
        is_active: true,
      },
    ],
    scholarship_applications: [],
    placement_opportunities: [
      {
        id: 'plc-1',
        company_name: 'NexaCloud Technologies',
        role_title: 'Software Development Engineer (SDE-1)',
        package_ctc: '₹14.5 LPA',
        job_type: 'full_time',
        location: 'Bengaluru (Hybrid)',
        min_cgpa: 7.5,
        eligible_departments: ['CSE', 'ECE'],
        deadline: '2026-12-18',
        description: 'Build scalable cloud-native microservices and AI developer workflows.',
        skills_required: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'System Design'],
        is_active: true,
      },
      {
        id: 'plc-2',
        company_name: 'QuantEdge AI Labs',
        role_title: 'Machine Learning Intern',
        package_ctc: '₹45,000 / Month',
        job_type: 'internship',
        location: 'Hyderabad',
        min_cgpa: 8.0,
        eligible_departments: ['CSE'],
        deadline: '2026-12-15',
        description: '6-month pre-placement internship working on LLM evaluation and RAG pipelines.',
        skills_required: ['Python', 'PyTorch', 'NLP', 'SQL'],
        is_active: true,
      },
      {
        id: 'plc-3',
        company_name: 'VoltCore Semiconductors',
        role_title: 'Embedded & VLSI Engineer',
        package_ctc: '₹11.2 LPA',
        job_type: 'full_time',
        location: 'Pune',
        min_cgpa: 7.0,
        eligible_departments: ['ECE', 'MECH'],
        deadline: '2026-12-22',
        description: 'Design firmware and verification testbenches for automotive microcontrollers.',
        skills_required: ['C/C++', 'Verilog', 'Embedded Linux'],
        is_active: true,
      },
      {
        id: 'plc-4',
        company_name: 'FinSight Analytics',
        role_title: 'Product & Business Analyst',
        package_ctc: '₹9.8 LPA',
        job_type: 'full_time',
        location: 'Mumbai',
        min_cgpa: 7.0,
        eligible_departments: ['CSE', 'MBA', 'MECH'],
        deadline: '2026-12-26',
        description: 'Analyze customer cohorts, financial risk models, and product growth metrics.',
        skills_required: ['SQL', 'Python', 'Tableau', 'Product Analytics'],
        is_active: true,
      },
    ],
    placement_applications: [
      {
        id: 'plapp-1',
        opportunity_id: 'plc-2',
        student_id: student1Id,
        resume_url: null,
        cover_note: 'Built RAG pipelines and neural network projects in Semester 5.',
        status: 'shortlisted',
        applied_at: '2026-11-25T10:15:00Z',
      },
    ],
    library_books: [
      {
        id: 'book-1',
        isbn: '978-0262033848',
        title: 'Introduction to Algorithms (4th Ed.)',
        author: 'Thomas H. Cormen, Charles E. Leiserson',
        subject: 'Algorithms',
        category: 'Computer Science',
        total_copies: 10,
        available_copies: 6,
        shelf_location: 'CS-A12',
        description: 'Comprehensive textbook on data structures, graph algorithms, and dynamic programming.',
        digital_resource_url: 'https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/',
        requires_permission: false,
      },
      {
        id: 'book-2',
        isbn: '978-0134685991',
        title: 'Effective Java',
        author: 'Joshua Bloch',
        subject: 'Software Engineering',
        category: 'Programming',
        total_copies: 6,
        available_copies: 4,
        shelf_location: 'CS-B04',
        description: 'Best practices for Java programming and object-oriented architecture.',
        digital_resource_url: 'https://www.oreilly.com/library/view/effective-java/9780134686097/',
        requires_permission: false,
      },
      {
        id: 'book-3',
        isbn: '978-1492032649',
        title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
        author: 'Aurélien Géron',
        subject: 'Machine Learning',
        category: 'Artificial Intelligence',
        total_copies: 8,
        available_copies: 5,
        shelf_location: 'AI-C02',
        description: 'Practical guide to building intelligent ML and deep learning systems.',
        digital_resource_url: 'https://www.oreilly.com/library/view/hands-on-machine-learning/9781098125967/',
        requires_permission: false,
      },
      {
        id: 'book-4',
        isbn: '978-0078022159',
        title: 'Database System Concepts',
        author: 'Abraham Silberschatz, Henry F. Korth',
        subject: 'DBMS',
        category: 'Databases',
        total_copies: 12,
        available_copies: 9,
        shelf_location: 'DB-A01',
        description: 'Core textbook for relational models, query processing, and transactions.',
        digital_resource_url: 'https://www.db-book.com/',
        requires_permission: false,
      },
      {
        id: 'book-5',
        isbn: '978-0132126953',
        title: 'Computer Networking: A Top-Down Approach',
        author: 'James F. Kurose, Keith W. Ross',
        subject: 'Computer Networks',
        category: 'Networking',
        total_copies: 7,
        available_copies: 3,
        shelf_location: 'NW-D07',
        description: 'Application-down exploration of internet protocols and network security.',
        digital_resource_url: null,
        requires_permission: true,
      },
    ],
    library_transactions: [
      {
        id: 'ltx-1',
        book_id: 'book-3',
        student_id: student1Id,
        issued_at: '2026-11-22T10:30:00Z',
        due_date: '2026-12-06',
        returned_at: null,
        fine_amount: 0,
        status: 'borrowed',
      },
      {
        id: 'ltx-2',
        book_id: 'book-1',
        student_id: student1Id,
        issued_at: '2026-10-10T14:00:00Z',
        due_date: '2026-10-24',
        returned_at: '2026-10-23T11:20:00Z',
        fine_amount: 0,
        status: 'returned',
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        title: 'End-Semester Theory Exam Schedule Published',
        content: 'The Semester 5 & Semester 7 end-semester examination timetable (Dec 14 – Dec 24, 2026) is now live. Verify your hall ticket code in the Examinations portal before December 10.',
        category: 'exam',
        department_id: null,
        priority: 'urgent',
        is_pinned: true,
        published_at: '2026-12-01T08:30:00Z',
      },
      {
        id: 'ann-2',
        title: 'Merit & Financial Aid Scholarship Window Closing Soon',
        content: 'Students eligible for the Merit Excellence Scholarship and Need-Cum-Merit Financial Aid must submit applications with supporting documents before December 28.',
        category: 'scholarship',
        department_id: null,
        priority: 'important',
        is_pinned: true,
        published_at: '2026-11-29T10:00:00Z',
      },
      {
        id: 'ann-3',
        title: 'NexaCloud & QuantEdge Campus Recruitment Drive',
        content: 'Pre-placement talks begin next Monday at 10:00 AM in the Main Auditorium. Eligible CSE & ECE students should upload updated resumes in the Placement portal.',
        category: 'placement',
        department_id: deptCSE,
        priority: 'important',
        is_pinned: false,
        published_at: '2026-11-28T11:15:00Z',
      },
      {
        id: 'ann-4',
        title: 'Extended Central Library Hours During Exam Prep',
        content: 'Starting December 7, the Central Library will stay open until 11:00 PM on weekdays and 8:00 PM on weekends for examination preparation.',
        category: 'college',
        department_id: null,
        priority: 'normal',
        is_pinned: false,
        published_at: '2026-11-26T09:00:00Z',
      },
      {
        id: 'ann-5',
        title: 'Winter Break & Holiday Notice',
        content: 'The institute will observe Winter Break from December 25, 2026 to January 4, 2027. Even semester classes resume January 5, 2027.',
        category: 'holiday',
        department_id: null,
        priority: 'normal',
        is_pinned: false,
        published_at: '2026-11-24T16:00:00Z',
      },
    ],
    service_requests: [
      {
        id: 'srv-1',
        student_id: student1Id,
        request_type: 'bonafide',
        title: 'Bonafide Certificate for Education Loan Renewal',
        details: 'Required for SBI Scholar Education Loan annual verification for Semester 5.',
        start_date: null,
        end_date: null,
        attachment_url: null,
        status: 'approved',
        admin_remarks: 'Verified and digitally signed. Collect hard copy from Academic Office Counter 2 if needed.',
        created_at: '2026-11-20T10:00:00Z',
        updated_at: '2026-11-22T15:30:00Z',
      },
      {
        id: 'srv-2',
        student_id: student1Id,
        request_type: 'leave',
        title: 'Medical Leave Request (2 Days)',
        details: 'Viral fever recovery; medical prescription attached at department office.',
        start_date: '2026-11-12',
        end_date: '2026-11-13',
        attachment_url: null,
        status: 'in_review',
        admin_remarks: 'Pending HOD verification for CS503 condonation.',
        created_at: '2026-11-14T09:15:00Z',
        updated_at: '2026-11-15T11:00:00Z',
      },
    ],
    chatbot_conversations: [
      {
        id: 'conv-welcome-1',
        user_id: student1Id,
        title: 'Semester 5 Attendance & Exam Prep',
        subject_context: 'CS501 - Machine Learning',
        created_at: '2026-12-01T14:00:00Z',
        updated_at: '2026-12-01T14:05:00Z',
      },
    ],
    chatbot_messages: [
      {
        id: 'cmsg-1',
        conversation_id: 'conv-welcome-1',
        user_id: student1Id,
        role: 'user',
        content: 'What is the minimum attendance requirement for exams?',
        sources: [],
        feedback: null,
        created_at: '2026-12-01T14:00:00Z',
      },
      {
        id: 'cmsg-2',
        conversation_id: 'conv-welcome-1',
        user_id: student1Id,
        role: 'assistant',
        content:
          'According to the **Official College Attendance Policy**:\n\n- Students must maintain a **minimum of 75% attendance** in each registered subject (theory and lab separately) to be eligible for end-semester examinations.\n- Attendance between **65% and 74.9%** may qualify for condonation with valid medical documentation and HOD approval.\n- In your current record, **CS503 (Distributed Cloud Systems)** is at **70.0%**, so please attend upcoming sessions or submit medical leave documentation via **Student Services**.',
        sources: [
          {
            id: 'kb-1',
            title: 'Attendance Policy & Shortage Guidelines',
            category: 'Attendance Policies',
          },
        ],
        feedback: 'helpful',
        created_at: '2026-12-01T14:00:05Z',
      },
    ],
    knowledge_documents: [
      {
        id: 'kb-1',
        title: 'Attendance Policy & Shortage Guidelines',
        category: 'Attendance Policies',
        file_name: 'attendance-policy-2026.txt',
        file_type: 'policy',
        content_text:
          'Official College Attendance Policy: Students must maintain a minimum of 75% attendance in each registered subject (theory and lab separately) to be eligible for end-semester examinations. Students between 65% and 74.9% may apply for condonation with valid medical documentation and HOD approval, subject to a condonation fee. Attendance below 65% results in detention for that subject. Medical leave applications must be submitted via Student Services within 5 working days of resuming classes.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-2',
        title: 'Library Rules, Hours & Borrowing Limits',
        category: 'Library Rules',
        file_name: 'library-handbook.txt',
        file_type: 'handbook',
        content_text:
          'Central Library Opening Hours: Monday to Friday from 8:00 AM to 9:00 PM; Saturday from 9:00 AM to 6:00 PM; closed on Sundays and public holidays (extended until 11:00 PM during semester exam weeks starting Dec 7). Undergraduate students may borrow up to 4 books for 14 days; postgraduate students up to 6 books for 21 days. Late return fine is ₹5 per day per book. Digital IEEE/ACM journals are accessible to authenticated students via the Library section.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-3',
        title: 'Fee Payment & Refund Guidelines',
        category: 'Fee Information',
        file_name: 'fee-guidelines-2026.txt',
        file_type: 'policy',
        content_text:
          'Semester Fee Payment Instructions: Semester fees include Tuition Fee, Lab Fee, Library Fee, and optional Hostel/Transport charges. Payments can be completed via the CampusMate Fees portal (when online payment gateway is active) or at the Accounts Office (Admin Block Ground Floor, 9:30 AM – 4:00 PM) via UPI, NetBanking, or Demand Draft. Late fee of ₹500 applies after the published due date. Official receipts are generated only upon confirmed settlement.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-4',
        title: 'Placement Eligibility & Career Cell Rules',
        category: 'Placement Information',
        file_name: 'placement-policy.txt',
        file_type: 'policy',
        content_text:
          'Training & Placement Cell Eligibility Criteria: Final-year and pre-final year students with CGPA >= 6.50 and zero active backlogs are eligible for Tier-1 campus recruitment drives (companies may specify higher CGPA cutoffs such as 7.5 or 8.0). Students must maintain at least 75% attendance in placement readiness workshops. Once a student receives a Dream/Core offer, they may apply for one upgrade offer above 1.5x CTC as per the One-Student-One-Job policy.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-5',
        title: 'Scholarships & Financial Aid Directory',
        category: 'Scholarship Information',
        file_name: 'scholarships-2026.txt',
        file_type: 'faq',
        content_text:
          'Available College Scholarships: 1) Merit Excellence Scholarship (CGPA >= 9.0, ₹40,000/year tuition waiver). 2) Need-Cum-Merit Financial Assistance (Family income < ₹4.5 LPA and CGPA >= 7.5, up to 50% tuition waiver). 3) Women in STEM Fellowship (₹25,000/year + mentorship for eligible B.Tech students with CGPA >= 8.0). Applications open each semester in the Fees & Scholarships portal.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-6',
        title: 'Examination Guidelines & Hall Ticket Rules',
        category: 'Examination Guidelines',
        file_name: 'exam-guidelines.txt',
        file_type: 'policy',
        content_text:
          'Examination Rules: Students must carry their physical College ID card and verified Hall Ticket to the exam hall 20 minutes prior to start time. Electronic smartwatches, mobile phones, and programmable calculators (unless explicitly permitted) are prohibited. Minimum passing mark is 40% in external semester exams and 50% combined (Internal + External). Revaluation requests open within 7 days of result publication.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-7',
        title: 'Hostel, Transport, Medical & Anti-Ragging Policy',
        category: 'Hostel Rules',
        file_name: 'hostel-and-campus-rules.txt',
        file_type: 'handbook',
        content_text:
          'Hostel & Campus Conduct: Hostel curfew is 9:30 PM on weekdays and 10:30 PM on weekends; night-out passes require parent confirmation via Student Services. Campus buses depart at 7:45 AM from 12 city routes and return at 4:45 PM. Campus Health Center operates 24/7 near Block D (Emergency Desk: +91-80-4100-9911). Zero-Tolerance Anti-Ragging Policy: Ragging in any physical, verbal, or digital form is strictly prohibited under UGC regulations. 24/7 Anti-Ragging Helpline: 1800-180-5522.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
      {
        id: 'kb-8',
        title: 'Academic Calendar & Leave Application Guide',
        category: 'Academic Calendar',
        file_name: 'academic-calendar-2026.txt',
        file_type: 'calendar',
        content_text:
          'Academic Calendar 2026-27 (Odd Semester): Classes commenced August 3, 2026. Mid-Semester Internal Exams: October 12–17, 2026. End-Semester Practical Exams: December 1–6, 2026. End-Semester Theory Examinations: December 14–24, 2026. Winter Break: December 25, 2026 – January 4, 2027. How to apply for leave: Navigate to Student Services -> New Request -> Select Leave Application, specify start/end dates and reason, and submit for HOD review.',
        status: 'approved',
        is_approved: true,
        created_at: '2026-08-01T09:00:00Z',
        updated_at: '2026-08-01T09:00:00Z',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        user_id: student1Id,
        title: 'Attendance Shortage Alert: CS503',
        message: 'Your attendance in Distributed Cloud Systems (CS503) is 70.0%, below the 75% minimum threshold.',
        category: 'attendance',
        link_url: '/portal/academics',
        is_read: false,
        created_at: '2026-12-01T09:00:00Z',
      },
      {
        id: 'notif-2',
        user_id: student1Id,
        title: 'Assignment Due Dec 5: Raft Consensus',
        message: 'CS503 Raft Consensus State Machine Simulation is due in 3 days.',
        category: 'assignment',
        link_url: '/portal/academics?tab=assignments',
        is_read: false,
        created_at: '2026-12-02T07:30:00Z',
      },
      {
        id: 'notif-3',
        user_id: student1Id,
        title: 'Semester 5 Fee Balance Due Dec 15',
        message: '₹24,000 pending out of ₹1,00,000 Semester 5 total fee.',
        category: 'fee',
        link_url: '/portal/fees',
        is_read: false,
        created_at: '2026-11-30T12:00:00Z',
      },
      {
        id: 'notif-4',
        user_id: student1Id,
        title: 'Shortlisted by QuantEdge AI Labs',
        message: 'Congratulations! You have been shortlisted for Machine Learning Intern technical interviews.',
        category: 'placement',
        link_url: '/portal/placements',
        is_read: true,
        created_at: '2026-11-28T16:40:00Z',
      },
    ],
    student_resumes: [
      {
        student_id: student1Id,
        headline: 'B.Tech CSE Pre-Final Year | Full-Stack & Machine Learning Engineer',
        summary:
          'Passionate Computer Science undergraduate (CGPA 8.74) experienced in Next.js, TypeScript, PostgreSQL, and PyTorch RAG systems.',
        skills: ['TypeScript', 'React', 'Next.js', 'Python', 'PyTorch', 'PostgreSQL', 'Docker'],
        education_json: [
          {
            degree: 'B.Tech in Computer Science & Engineering',
            institution: 'Shivvvv College of Engineering',
            year: '2024 – 2028',
            score: '8.74 CGPA (Sem 1–4)',
          },
        ],
        projects_json: [
          {
            title: 'Distributed KV Store in Go',
            tech: 'Go, Raft, gRPC',
            description: 'Fault-tolerant replicated key-value store with leader election and snapshotting.',
          },
          {
            title: 'Campus Study RAG Assistant',
            tech: 'Python, FastAPI, pgvector',
            description: 'Semantic search engine indexing 200+ lecture slides for instant exam revision.',
          },
        ],
        experience_json: [
          {
            role: 'Summer Software Engineering Intern',
            company: 'CloudSpark Labs',
            duration: 'May 2026 – Jul 2026',
            details: 'Built React analytics dashboards and optimized PostgreSQL reporting queries by 38%.',
          },
        ],
        uploaded_resume_url: null,
        updated_at: '2026-11-24T10:00:00Z',
      },
    ],
  };
}

let memoryCache: DemoDatabase | null = null;

export function getDemoDb(): DemoDatabase {
  if (memoryCache) return memoryCache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      memoryCache = JSON.parse(raw) as DemoDatabase;
      return memoryCache;
    }
  } catch {
    // Re-seed if corrupted
  }
  const initial = buildInitialDemoDb();
  saveDemoDb(initial);
  return initial;
}

export function saveDemoDb(db: DemoDatabase): void {
  memoryCache = db;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(DEMO_UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // In read-only serverless environment, memoryCache still holds state
  }
}
