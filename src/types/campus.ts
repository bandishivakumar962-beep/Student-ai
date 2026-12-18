export type UserRole = 'student' | 'faculty' | 'admin';

export interface Department {
  id: string;
  code: string;
  name: string;
  head_name: string;
  email: string;
  phone: string | null;
  office_location: string | null;
  description: string | null;
}

export interface Course {
  id: string;
  department_id: string;
  code: string;
  name: string;
  degree_type: string;
  duration_years: number;
  total_semesters: number;
}

export interface StudentProfile {
  id: string;
  full_name: string;
  student_id: string | null;
  email: string;
  role: UserRole;
  department_id: string | null;
  department_name?: string;
  department_code?: string;
  course_id: string | null;
  course_name?: string;
  year_of_study: number;
  semester: number;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
  address: string | null;
  emergency_contact: string | null;
  cgpa: number;
  email_verified: boolean;
  created_at: string;
}

export interface FacultyMember {
  id: string;
  department_id: string;
  department_name?: string;
  department_code?: string;
  employee_id: string;
  full_name: string;
  designation: string;
  official_email: string;
  office_hours: string;
  office_room: string | null;
  specialization: string | null;
  phone: string | null;
  is_contact_public: boolean;
}

export interface Subject {
  id: string;
  department_id: string;
  course_id: string | null;
  code: string;
  name: string;
  semester: number;
  credits: number;
  faculty_id: string | null;
  faculty_name?: string;
  description: string | null;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  subject_id: string;
  subject_code?: string;
  subject_name?: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks: string | null;
}

export interface SubjectAttendanceSummary {
  subject_id: string;
  subject_code: string;
  subject_name: string;
  faculty_name: string;
  total_classes: number;
  attended_classes: number;
  percentage: number;
  status: 'Good' | 'Borderline' | 'Shortage';
}

export interface TimetableSlot {
  id: string;
  department_id: string;
  semester: number;
  day_of_week: number; // 1=Mon ... 6=Sat
  start_time: string;
  end_time: string;
  subject_id: string;
  subject_code?: string;
  subject_name?: string;
  faculty_id: string | null;
  faculty_name?: string;
  room_number: string;
  session_type: 'lecture' | 'lab' | 'tutorial';
}

export interface AssignmentItem {
  id: string;
  subject_id: string;
  subject_code?: string;
  subject_name?: string;
  faculty_name?: string;
  title: string;
  description: string;
  due_date: string;
  max_marks: number;
  attachment_url: string | null;
  submission?: AssignmentSubmission | null;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  file_url: string;
  file_name: string;
  notes: string | null;
  submitted_at: string;
  status: 'submitted' | 'graded' | 'late';
  marks_obtained: number | null;
  feedback: string | null;
}

export interface ExaminationItem {
  id: string;
  subject_id: string;
  subject_code?: string;
  subject_name?: string;
  exam_type: 'internal' | 'semester' | 'practical';
  title: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  hall_number: string;
  instructions: string | null;
  hall_ticket_code: string | null;
  semester: number;
}

export interface ResultRecord {
  id: string;
  student_id: string;
  subject_id: string;
  subject_code?: string;
  subject_name?: string;
  credits?: number;
  semester: number;
  academic_year: string;
  internal_marks: number;
  external_marks: number;
  total_marks: number;
  max_marks: number;
  grade: string;
  grade_points: number;
  status: 'published' | 'pending';
}

export interface FeeRecord {
  id: string;
  student_id: string;
  semester: number;
  academic_year: string;
  tuition_fee: number;
  lab_fee: number;
  library_fee: number;
  hostel_fee: number;
  total_amount: number;
  paid_amount: number;
  due_date: string;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
  payment_reference: string | null;
  payment_method: string | null;
  paid_at: string | null;
  receipt_number: string | null;
}

export interface ScholarshipItem {
  id: string;
  title: string;
  provider: string;
  amount: string;
  eligibility_criteria: string;
  deadline: string;
  category: string;
  description: string;
  is_active: boolean;
  application_status?: string | null;
}

export interface PlacementOpportunity {
  id: string;
  company_name: string;
  role_title: string;
  package_ctc: string;
  job_type: 'full_time' | 'internship';
  location: string;
  min_cgpa: number;
  eligible_departments: string[];
  deadline: string;
  description: string;
  skills_required: string[];
  is_active: boolean;
  application_status?: string | null;
}

export interface PlacementApplication {
  id: string;
  opportunity_id: string;
  company_name?: string;
  role_title?: string;
  student_id: string;
  resume_url: string | null;
  cover_note: string | null;
  status: 'applied' | 'shortlisted' | 'interview' | 'offered' | 'rejected';
  applied_at: string;
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  total_copies: number;
  available_copies: number;
  shelf_location: string;
  description: string | null;
  digital_resource_url: string | null;
  requires_permission: boolean;
}

export interface LibraryTransaction {
  id: string;
  book_id: string;
  book_title?: string;
  book_author?: string;
  student_id: string;
  issued_at: string;
  due_date: string;
  returned_at: string | null;
  fine_amount: number;
  status: 'borrowed' | 'returned' | 'overdue';
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: 'college' | 'department' | 'exam' | 'placement' | 'event' | 'holiday' | 'scholarship';
  department_id: string | null;
  priority: 'normal' | 'important' | 'urgent';
  is_pinned: boolean;
  published_at: string;
}

export interface ServiceRequestItem {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  request_type: 'leave' | 'bonafide' | 'id_card' | 'transcript' | 'grievance' | 'counselling' | 'hostel' | 'transport';
  title: string;
  details: string;
  start_date: string | null;
  end_date: string | null;
  attachment_url: string | null;
  status: 'pending' | 'in_review' | 'approved' | 'rejected' | 'resolved';
  admin_remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatbotConversation {
  id: string;
  user_id: string;
  title: string;
  subject_context: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatbotMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: Array<{ id: string; title: string; category: string }>;
  feedback: 'helpful' | 'not_helpful' | null;
  created_at: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: string;
  file_name: string | null;
  file_type: string;
  content_text: string;
  status: 'processing' | 'approved' | 'archived';
  is_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: 'assignment' | 'exam' | 'attendance' | 'fee' | 'placement' | 'announcement' | 'service';
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface StudentResume {
  student_id: string;
  headline: string;
  summary: string;
  skills: string[];
  education_json: Array<{ degree: string; institution: string; year: string; score: string }>;
  projects_json: Array<{ title: string; tech: string; description: string }>;
  experience_json: Array<{ role: string; company: string; duration: string; details: string }>;
  uploaded_resume_url: string | null;
  updated_at: string;
}

export interface SystemConfigStatus {
  supabaseConfigured: boolean;
  supabaseServiceConfigured: boolean;
  aiProvider: 'openai' | 'gemini' | 'custom' | 'local-rag';
  aiConfigured: boolean;
  paymentProvider: string;
  paymentConfigured: boolean;
  demoMode: boolean;
}
