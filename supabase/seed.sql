-- ============================================================
-- CampusMate AI - Sample College Data Seed
-- Run after supabase/schema.sql in your Supabase SQL Editor
-- ============================================================

-- 1. Departments
INSERT INTO public.departments (id, code, name, head_name, email, phone, office_location, description)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'CSE', 'Computer Science & Engineering', 'Dr. Arvind Kulkarni', 'cse.hod@campusmate.edu', '+91-80-4100-1001', 'Academic Block A, Floor 3', 'Focuses on AI, distributed systems, cybersecurity, and software engineering.'),
  ('11111111-1111-1111-1111-111111111102', 'ECE', 'Electronics & Communication Engineering', 'Dr. Meera Subramanian', 'ece.hod@campusmate.edu', '+91-80-4100-1002', 'Academic Block B, Floor 2', 'Specializes in VLSI, embedded systems, IoT, and wireless networks.'),
  ('11111111-1111-1111-1111-111111111103', 'MECH', 'Mechanical Engineering', 'Dr. Rajeshwar Nair', 'mech.hod@campusmate.edu', '+91-80-4100-1003', 'Engineering Wing C, Floor 1', 'Covers robotics, CAD/CAM, thermodynamics, and smart manufacturing.'),
  ('11111111-1111-1111-1111-111111111104', 'MBA', 'Management Studies', 'Dr. Priya Deshmukh', 'mba.hod@campusmate.edu', '+91-80-4100-1004', 'Management Block D, Floor 2', 'Offers specializations in Finance, Analytics, Marketing, and HR.')
ON CONFLICT (code) DO NOTHING;

-- 2. Courses
INSERT INTO public.courses (id, department_id, code, name, degree_type, duration_years, total_semesters)
VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'BTECH-CSE', 'B.Tech Computer Science & Engineering', 'B.Tech', 4, 8),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'BTECH-ECE', 'B.Tech Electronics & Communication', 'B.Tech', 4, 8),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'BTECH-MECH', 'B.Tech Mechanical Engineering', 'B.Tech', 4, 8),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111104', 'MBA-GEN', 'Master of Business Administration', 'MBA', 2, 4)
ON CONFLICT (code) DO NOTHING;

-- 3. Faculty
INSERT INTO public.faculty (id, department_id, employee_id, full_name, designation, official_email, office_hours, office_room, specialization, phone, is_contact_public)
VALUES
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111101', 'FAC-CSE-01', 'Dr. Arvind Kulkarni', 'Professor & HOD', 'arvind.kulkarni@campusmate.edu', 'Mon–Fri, 2:00 PM – 4:00 PM', 'A-301', 'Distributed Systems & Cloud Computing', '+91-80-4100-1101', true),
  ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111101', 'FAC-CSE-02', 'Prof. Sneha Sharma', 'Associate Professor', 'sneha.sharma@campusmate.edu', 'Tue & Thu, 11:00 AM – 1:00 PM', 'A-308', 'Machine Learning & NLP', '+91-80-4100-1102', true),
  ('33333333-3333-3333-3333-333333333303', '11111111-1111-1111-1111-111111111101', 'FAC-CSE-03', 'Prof. Vikram Menon', 'Assistant Professor', 'vikram.menon@campusmate.edu', 'Mon & Wed, 3:00 PM – 5:00 PM', 'A-312', 'Database Systems & Web Architecture', '+91-80-4100-1103', true),
  ('33333333-3333-3333-3333-333333333304', '11111111-1111-1111-1111-111111111102', 'FAC-ECE-01', 'Dr. Meera Subramanian', 'Professor & HOD', 'meera.s@campusmate.edu', 'Mon–Thu, 1:30 PM – 3:30 PM', 'B-201', 'VLSI Design & Low-Power Circuits', '+91-80-4100-1201', true),
  ('33333333-3333-3333-3333-333333333305', '11111111-1111-1111-1111-111111111103', 'FAC-MECH-01', 'Dr. Rajeshwar Nair', 'Professor & HOD', 'rajeshwar.nair@campusmate.edu', 'Wed & Fri, 10:00 AM – 12:00 PM', 'C-101', 'Robotics & Industrial Automation', '+91-80-4100-1301', true)
ON CONFLICT (employee_id) DO NOTHING;

-- 4. Subjects
INSERT INTO public.subjects (id, department_id, course_id, code, name, semester, credits, faculty_id, description)
VALUES
  ('44444444-4444-4444-4444-444444444401', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'CS501', 'Machine Learning & Neural Networks', 5, 4, '33333333-3333-3333-3333-333333333302', 'Supervised, unsupervised learning, deep neural networks, and model evaluation.'),
  ('44444444-4444-4444-4444-444444444402', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'CS502', 'Database Management Systems', 5, 4, '33333333-3333-3333-3333-333333333303', 'Relational algebra, SQL optimization, transactions, indexing, and NoSQL.'),
  ('44444444-4444-4444-4444-444444444403', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'CS503', 'Distributed Cloud Systems', 5, 4, '33333333-3333-3333-3333-333333333301', 'Consensus algorithms, microservices, containers, and fault tolerance.'),
  ('44444444-4444-4444-4444-444444444404', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'CS504', 'Computer Networks & Security', 5, 3, '33333333-3333-3333-3333-333333333301', 'TCP/IP stack, routing protocols, TLS cryptography, and network defense.'),
  ('44444444-4444-4444-4444-444444444405', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'CS505', 'Software Engineering Lab', 5, 2, '33333333-3333-3333-3333-333333333303', 'Agile architecture, automated testing, CI/CD, and system design.')
ON CONFLICT (code) DO NOTHING;

-- 5. Official Knowledge Base Documents (Approved for CampusMate AI RAG)
INSERT INTO public.knowledge_documents (id, title, category, file_name, file_type, content_text, status, is_approved)
VALUES
  ('99999999-9999-9999-9999-999999999901', 'Attendance Policy & Shortage Guidelines', 'Attendance Policies', 'attendance-policy-2026.txt', 'policy',
   'Official College Attendance Policy: Students must maintain a minimum of 75% attendance in each registered subject (theory and lab separately) to be eligible for end-semester examinations. Students between 65% and 74.9% may apply for condonation with valid medical documentation and HOD approval, subject to a condonation fee. Attendance below 65% results in detention for that subject. Medical leave applications must be submitted via Student Services within 5 working days of resuming classes.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999902', 'Library Rules, Hours & Borrowing Limits', 'Library Rules', 'library-handbook.txt', 'handbook',
   'Central Library Opening Hours: Monday to Friday from 8:00 AM to 9:00 PM; Saturday from 9:00 AM to 6:00 PM; closed on Sundays and gazetted public holidays (extended until 11:00 PM during semester exam weeks). Undergraduate students may borrow up to 4 books for 14 days; postgraduate students up to 6 books for 21 days. Late return fine is Rs. 5 per day per book. Digital IEEE/ACM journals are accessible to authenticated students via the Library section.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999903', 'Fee Payment & Refund Guidelines', 'Fee Information', 'fee-guidelines-2026.txt', 'policy',
   'Semester Fee Payment Instructions: Semester fees include Tuition Fee, Lab Fee, Library Fee, and optional Hostel/Transport charges. Payments can be completed via the CampusMate Fees portal (when online payment gateway is active) or at the Accounts Office (Admin Block Ground Floor, 9:30 AM – 4:00 PM) via UPI, NetBanking, or Demand Draft. Late fee of Rs. 500 applies after the published due date. Official receipts are generated only upon confirmed settlement.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999904', 'Placement Eligibility & Career Cell Rules', 'Placement Information', 'placement-policy.txt', 'policy',
   'Training & Placement Cell Eligibility Criteria: Final-year and pre-final year students with CGPA >= 6.50 and zero active backlogs are eligible for Tier-1 campus recruitment drives (companies may specify higher CGPA cutoffs). Students must maintain at least 75% attendance in placement readiness workshops. Once a student receives a Dream/Core offer, they may apply for one upgrade offer above 1.5x CTC as per the One-Student-One-Job policy.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999905', 'Scholarships & Financial Aid Directory', 'Scholarship Information', 'scholarships-2026.txt', 'faq',
   'Available College Scholarships: 1) Merit Excellence Scholarship (Top 5% CGPA >= 9.0, Rs. 40,000/year tuition waiver). 2) Need-Cum-Merit Financial Assistance (Family income < Rs. 4.5 LPA and CGPA >= 7.5, up to 50% tuition waiver). 3) Women in STEM Fellowship (Rs. 25,000/year for eligible B.Tech students). 4) National & State E-Grant Portal support via Student Welfare Cell. Applications open each semester in the Fees & Scholarships portal.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999906', 'Examination Guidelines & Hall Ticket Rules', 'Examination Guidelines', 'exam-guidelines.txt', 'policy',
   'Examination Rules: Students must carry their physical College ID card and verified Hall Ticket to the exam hall 20 minutes prior to start time. Electronic smartwatches, mobile phones, and programmable calculators (unless explicitly permitted) are prohibited. Minimum passing mark is 40% in external semester exams and 50% combined (Internal + External). Revaluation requests open within 7 days of result publication.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999907', 'Hostel, Transport & Anti-Ragging Policy', 'Hostel Rules', 'hostel-and-campus-rules.txt', 'handbook',
   'Hostel & Campus Conduct: Hostel curfew is 9:30 PM on weekdays and 10:30 PM on weekends; night-out passes require parent confirmation via Student Services. Campus buses depart at 7:45 AM from 12 city routes and return at 4:45 PM. Zero-Tolerance Anti-Ragging Policy: Ragging in any physical, verbal, or digital form is a punishable offense under UGC regulations. 24/7 Anti-Ragging Helpline: 1800-180-5522 or Campus Security Desk at +91-80-4100-9911.',
   'approved', true),
  ('99999999-9999-9999-9999-999999999908', 'Academic Calendar 2026-27 (Odd Semester)', 'Academic Calendar', 'academic-calendar-2026.txt', 'calendar',
   'Academic Calendar Highlights: Classes commence August 3, 2026. Mid-Semester Internal Exams: October 12–17, 2026. TechFest & Cultural Week: November 6–8, 2026. Last Working Day: November 27, 2026. End-Semester Practical Exams: December 1–5, 2026. End-Semester Theory Examinations: December 14–24, 2026. Winter Break: December 25, 2026 – January 4, 2027.',
   'approved', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Library Books
INSERT INTO public.library_books (isbn, title, author, subject, category, total_copies, available_copies, shelf_location, description, requires_permission)
VALUES
  ('978-0262033848', 'Introduction to Algorithms (4th Ed.)', 'Thomas H. Cormen, Charles E. Leiserson', 'Algorithms', 'Computer Science', 10, 6, 'CS-A12', 'Comprehensive textbook on data structures, graph algorithms, and dynamic programming.', false),
  ('978-0134685991', 'Effective Java', 'Joshua Bloch', 'Software Engineering', 'Programming', 6, 4, 'CS-B04', 'Best practices for Java programming and object-oriented architecture.', false),
  ('978-1492032649', 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', 'Aurélien Géron', 'Machine Learning', 'Artificial Intelligence', 8, 5, 'AI-C02', 'Practical guide to building intelligent ML and deep learning systems.', false),
  ('978-0078022159', 'Database System Concepts', 'Abraham Silberschatz, Henry F. Korth', 'DBMS', 'Databases', 12, 9, 'DB-A01', 'Core textbook for relational models, query processing, and transactions.', false),
  ('978-0132126953', 'Computer Networking: A Top-Down Approach', 'James F. Kurose, Keith W. Ross', 'Computer Networks', 'Networking', 7, 3, 'NW-D07', 'Application-down exploration of internet protocols and network security.', true)
ON CONFLICT (isbn) DO NOTHING;

-- 7. Scholarships
INSERT INTO public.scholarships (title, provider, amount, eligibility_criteria, deadline, category, description)
VALUES
  ('Merit Excellence Scholarship 2026', 'CampusMate Academic Trust', '₹40,000 / Year', 'CGPA >= 9.0 with zero backlogs and >= 85% attendance', '2026-12-30', 'Merit', 'Awarded to top-performing students across all engineering and management programs.'),
  ('Need-Cum-Merit Financial Aid', 'Student Welfare Directorate', 'Up to 50% Tuition Waiver', 'Annual family income < ₹4.5 LPA and CGPA >= 7.5', '2026-12-28', 'Financial Aid', 'Supports deserving students with demonstrated financial need.'),
  ('Women in STEM Fellowship', 'National Tech Foundation', '₹25,000 + Mentorship', 'Female B.Tech students in Semesters 3–8 with CGPA >= 8.0', '2027-01-15', 'STEM Diversity', 'Includes annual stipend, industry mentorship, and conference travel grant.')
ON CONFLICT DO NOTHING;

-- 8. Placement Opportunities
INSERT INTO public.placement_opportunities (company_name, role_title, package_ctc, job_type, location, min_cgpa, eligible_departments, deadline, description, skills_required)
VALUES
  ('NexaCloud Technologies', 'Software Development Engineer (SDE-1)', '₹14.5 LPA', 'full_time', 'Bengaluru (Hybrid)', 7.50, ARRAY['CSE', 'ECE'], '2026-12-18', 'Build scalable cloud-native microservices and AI developer workflows.', ARRAY['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'System Design']),
  ('QuantEdge AI Labs', 'Machine Learning Intern', '₹45,000 / Month', 'internship', 'Hyderabad', 8.00, ARRAY['CSE'], '2026-12-15', '6-month pre-placement internship working on LLM evaluation and RAG pipelines.', ARRAY['Python', 'PyTorch', 'NLP', 'SQL']),
  ('VoltCore Semiconductors', 'Embedded & VLSI Engineer', '₹11.2 LPA', 'full_time', 'Pune', 7.00, ARRAY['ECE', 'MECH'], '2026-12-22', 'Design firmware and verification testbenches for automotive microcontrollers.', ARRAY['C/C++', 'Verilog', 'Embedded Linux']),
  ('FinSight Analytics', 'Product & Business Analyst', '₹9.8 LPA', 'full_time', 'Mumbai', 7.00, ARRAY['CSE', 'MBA', 'MECH'], '2026-12-26', 'Analyze customer cohorts, financial risk models, and product growth metrics.', ARRAY['SQL', 'Python', 'Tableau', 'Product Analytics'])
ON CONFLICT DO NOTHING;

-- 9. Announcements
INSERT INTO public.announcements (title, content, category, priority, is_pinned)
VALUES
  ('End-Semester Theory Exam Schedule Published', 'The Semester 5 & Semester 7 end-semester examination timetable (Dec 14 – Dec 24, 2026) is now live. Verify your hall ticket code in the Examinations portal before December 10.', 'exam', 'urgent', true),
  ('Merit & Financial Aid Scholarship Window Closing Soon', 'Students eligible for the Merit Excellence Scholarship and Need-Cum-Merit Financial Aid must submit applications with supporting documents before December 28.', 'scholarship', 'important', true),
  ('NexaCloud & QuantEdge Campus Recruitment Drive', 'Pre-placement talks begin next Monday at 10:00 AM in the Main Auditorium. Eligible CSE & ECE students should upload updated resumes in the Placement portal.', 'placement', 'important', false),
  ('Extended Central Library Hours During Exam Prep', 'Starting December 7, the Central Library will stay open until 11:00 PM on weekdays and 8:00 PM on weekends for examination preparation.', 'college', 'normal', false),
  ('Winter Break & Holiday Notice', 'The institute will observe Winter Break from December 25, 2026 to January 4, 2027. Even semester classes resume January 5, 2027.', 'holiday', 'normal', false)
ON CONFLICT DO NOTHING;
