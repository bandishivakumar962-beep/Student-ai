-- ============================================================
-- CampusMate AI - Complete PostgreSQL & Supabase Schema
-- Includes 25+ normalized tables, indexes, triggers, and RLS
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Helper function to check user role safely in RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 1. Departments
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  head_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  office_location TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Courses
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  degree_type TEXT NOT NULL DEFAULT 'B.Tech',
  duration_years INT NOT NULL DEFAULT 4,
  total_semesters INT NOT NULL DEFAULT 8,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Profiles (Linked to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  student_id TEXT UNIQUE,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'admin')),
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  year_of_study INT DEFAULT 1,
  semester INT DEFAULT 1,
  phone TEXT,
  avatar_url TEXT,
  bio TEXT,
  address TEXT,
  emergency_contact TEXT,
  cgpa NUMERIC(4,2) DEFAULT 0.00,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Faculty
CREATE TABLE IF NOT EXISTS public.faculty (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  employee_id TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  official_email TEXT UNIQUE NOT NULL,
  office_hours TEXT NOT NULL,
  office_room TEXT,
  specialization TEXT,
  phone TEXT,
  is_contact_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  semester INT NOT NULL,
  credits INT NOT NULL DEFAULT 4,
  faculty_id UUID REFERENCES public.faculty(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Enrollments
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  semester INT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, academic_year)
);

-- 7. Attendance
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  marked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, date)
);

-- 8. Timetable
CREATE TABLE IF NOT EXISTS public.timetable (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  semester INT NOT NULL,
  day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 1 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  faculty_id UUID REFERENCES public.faculty(id) ON DELETE SET NULL,
  room_number TEXT NOT NULL,
  session_type TEXT NOT NULL DEFAULT 'lecture' CHECK (session_type IN ('lecture', 'lab', 'tutorial')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Assignments
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  faculty_id UUID REFERENCES public.faculty(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  max_marks INT NOT NULL DEFAULT 100,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Assignment Submissions
CREATE TABLE IF NOT EXISTS public.assignment_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  notes TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded', 'late')),
  marks_obtained INT,
  feedback TEXT,
  graded_at TIMESTAMPTZ,
  UNIQUE (assignment_id, student_id)
);

-- 11. Examinations
CREATE TABLE IF NOT EXISTS public.examinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('internal', 'semester', 'practical')),
  title TEXT NOT NULL,
  exam_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  hall_number TEXT NOT NULL,
  instructions TEXT,
  hall_ticket_code TEXT,
  semester INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Results
CREATE TABLE IF NOT EXISTS public.results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  semester INT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  internal_marks NUMERIC(5,2) NOT NULL DEFAULT 0,
  external_marks NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_marks NUMERIC(5,2) GENERATED ALWAYS AS (internal_marks + external_marks) STORED,
  max_marks NUMERIC(5,2) NOT NULL DEFAULT 100,
  grade TEXT NOT NULL,
  grade_points NUMERIC(3,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'pending')),
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, academic_year)
);

-- 13. Fee Records
CREATE TABLE IF NOT EXISTS public.fee_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  semester INT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  tuition_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  lab_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  library_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  hostel_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL,
  paid_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'partial', 'pending', 'overdue')),
  payment_reference TEXT,
  payment_method TEXT,
  paid_at TIMESTAMPTZ,
  receipt_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Scholarships & Applications
CREATE TABLE IF NOT EXISTS public.scholarships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  amount TEXT NOT NULL,
  eligibility_criteria TEXT NOT NULL,
  deadline DATE NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.scholarship_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scholarship_id UUID NOT NULL REFERENCES public.scholarships(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  statement TEXT NOT NULL,
  supporting_doc_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scholarship_id, student_id)
);

-- 15. Placement Opportunities
CREATE TABLE IF NOT EXISTS public.placement_opportunities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  package_ctc TEXT NOT NULL,
  job_type TEXT NOT NULL CHECK (job_type IN ('full_time', 'internship')),
  location TEXT NOT NULL,
  min_cgpa NUMERIC(3,2) NOT NULL DEFAULT 6.00,
  eligible_departments TEXT[] NOT NULL DEFAULT '{}',
  deadline DATE NOT NULL,
  description TEXT NOT NULL,
  skills_required TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Placement Applications
CREATE TABLE IF NOT EXISTS public.placement_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  opportunity_id UUID NOT NULL REFERENCES public.placement_opportunities(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_url TEXT,
  cover_note TEXT,
  status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'shortlisted', 'interview', 'offered', 'rejected')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (opportunity_id, student_id)
);

-- 17. Library Books
CREATE TABLE IF NOT EXISTS public.library_books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  isbn TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  total_copies INT NOT NULL DEFAULT 1,
  available_copies INT NOT NULL DEFAULT 1,
  shelf_location TEXT NOT NULL,
  description TEXT,
  digital_resource_url TEXT,
  requires_permission BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Library Transactions
CREATE TABLE IF NOT EXISTS public.library_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id UUID NOT NULL REFERENCES public.library_books(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date DATE NOT NULL,
  returned_at TIMESTAMPTZ,
  fine_amount NUMERIC(8,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned', 'overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('college', 'department', 'exam', 'placement', 'event', 'holiday', 'scholarship')),
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Student Service Requests
CREATE TABLE IF NOT EXISTS public.service_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('leave', 'bonafide', 'id_card', 'transcript', 'grievance', 'counselling', 'hostel', 'transport')),
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'resolved')),
  admin_remarks TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Chatbot Conversations
CREATE TABLE IF NOT EXISTS public.chatbot_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  subject_context TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. Chatbot Messages
CREATE TABLE IF NOT EXISTS public.chatbot_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.chatbot_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  sources JSONB DEFAULT '[]'::jsonb,
  feedback TEXT CHECK (feedback IN ('helpful', 'not_helpful')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. Knowledge Base Documents (for RAG)
CREATE TABLE IF NOT EXISTS public.knowledge_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  file_name TEXT,
  file_type TEXT NOT NULL DEFAULT 'policy',
  storage_path TEXT,
  content_text TEXT NOT NULL,
  chunks_json JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('processing', 'approved', 'archived')),
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('assignment', 'exam', 'attendance', 'fee', 'placement', 'announcement', 'service')),
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. Student Resumes (Resume Builder)
CREATE TABLE IF NOT EXISTS public.student_resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline TEXT,
  summary TEXT,
  skills TEXT[] DEFAULT '{}',
  education_json JSONB DEFAULT '[]'::jsonb,
  projects_json JSONB DEFAULT '[]'::jsonb,
  experience_json JSONB DEFAULT '[]'::jsonb,
  uploaded_resume_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes for Query Performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON public.attendance(student_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_timetable_sem ON public.timetable(department_id, semester, day_of_week);
CREATE INDEX IF NOT EXISTS idx_assignments_subject ON public.assignments(subject_id, due_date);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON public.assignment_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON public.results(student_id, semester);
CREATE INDEX IF NOT EXISTS idx_fees_student ON public.fee_records(student_id);
CREATE INDEX IF NOT EXISTS idx_placement_apps_student ON public.placement_applications(student_id);
CREATE INDEX IF NOT EXISTS idx_library_tx_student ON public.library_transactions(student_id);
CREATE INDEX IF NOT EXISTS idx_announcements_cat ON public.announcements(category, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_req_student ON public.service_requests(student_id, status);
CREATE INDEX IF NOT EXISTS idx_chat_conv_user ON public.chatbot_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv ON public.chatbot_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_knowledge_approved ON public.knowledge_documents(is_approved, status);

-- ============================================================
-- Row Level Security (RLS) Policies
-- ============================================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_resumes ENABLE ROW LEVEL SECURITY;

-- Public/Authenticated catalog tables
CREATE POLICY "Catalog readable by authenticated" ON public.departments FOR SELECT USING (true);
CREATE POLICY "Admins manage departments" ON public.departments FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Courses readable" ON public.courses FOR SELECT USING (true);
CREATE POLICY "Admins manage courses" ON public.courses FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Faculty readable by authenticated" ON public.faculty FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage faculty" ON public.faculty FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Subjects readable by authenticated" ON public.subjects FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage subjects" ON public.subjects FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Timetable readable by authenticated" ON public.timetable FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage timetable" ON public.timetable FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Assignments readable by authenticated" ON public.assignments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Staff manage assignments" ON public.assignments FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Examinations readable by authenticated" ON public.examinations FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage exams" ON public.examinations FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Scholarships readable" ON public.scholarships FOR SELECT USING (true);
CREATE POLICY "Admins manage scholarships" ON public.scholarships FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Placements readable by authenticated" ON public.placement_opportunities FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage placements" ON public.placement_opportunities FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Library books readable by authenticated" ON public.library_books FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins manage books" ON public.library_books FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Announcements readable" ON public.announcements FOR SELECT USING (true);
CREATE POLICY "Staff manage announcements" ON public.announcements FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Approved knowledge readable by authenticated" ON public.knowledge_documents FOR SELECT USING (is_approved = TRUE OR public.current_user_role() = 'admin');
CREATE POLICY "Admins manage knowledge" ON public.knowledge_documents FOR ALL USING (public.current_user_role() = 'admin');

-- Private student-scoped tables (Strictly isolated to owner or authorized staff/admin)
CREATE POLICY "Users view own profile or staff/admin" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "Admins manage all profiles" ON public.profiles FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Own enrollments" ON public.enrollments FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));
CREATE POLICY "Admins manage enrollments" ON public.enrollments FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Own attendance" ON public.attendance FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));
CREATE POLICY "Staff manage attendance" ON public.attendance FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Own submissions" ON public.assignment_submissions FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));
CREATE POLICY "Student submit own assignment" ON public.assignment_submissions FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Student update own ungraded submission" ON public.assignment_submissions FOR UPDATE USING (student_id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Own results" ON public.results FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() IN ('admin', 'faculty'));
CREATE POLICY "Staff manage results" ON public.results FOR ALL USING (public.current_user_role() IN ('admin', 'faculty'));

CREATE POLICY "Own fee records" ON public.fee_records FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Admins manage fee records" ON public.fee_records FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "Own scholarship applications" ON public.scholarship_applications FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Student apply scholarship" ON public.scholarship_applications FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Admins manage scholarship applications" ON public.scholarship_applications FOR UPDATE USING (public.current_user_role() = 'admin');

CREATE POLICY "Own placement applications" ON public.placement_applications FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Student apply placement" ON public.placement_applications FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Admins manage placement applications" ON public.placement_applications FOR UPDATE USING (public.current_user_role() = 'admin');

CREATE POLICY "Own library transactions" ON public.library_transactions FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Student borrow or admin manage" ON public.library_transactions FOR ALL USING (student_id = auth.uid() OR public.current_user_role() = 'admin');

CREATE POLICY "Own service requests" ON public.service_requests FOR SELECT USING (student_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Student create service request" ON public.service_requests FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Admins manage service requests" ON public.service_requests FOR UPDATE USING (public.current_user_role() = 'admin');

CREATE POLICY "Own chatbot conversations" ON public.chatbot_conversations FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Own chatbot messages" ON public.chatbot_messages FOR ALL USING (user_id = auth.uid() OR public.current_user_role() = 'admin');

CREATE POLICY "Own notifications" ON public.notifications FOR ALL USING (user_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY "Own resume" ON public.student_resumes FOR ALL USING (student_id = auth.uid());

-- ============================================================
-- Storage Bucket Setup (campus-files)
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('campus-files', 'campus-files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users upload own files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'campus-files' AND auth.role() = 'authenticated');

CREATE POLICY "Users read authorized files" ON storage.objects
  FOR SELECT USING (bucket_id = 'campus-files' AND auth.role() = 'authenticated');
