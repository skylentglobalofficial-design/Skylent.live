/**
 * ========================================
 * Skylent — Site Content Configuration
 * ========================================
 */

export interface Lab {
  id: string;
  courseSlug: string;
  title: string;
  type: "python" | "sql" | "data-analytics";
  problem: string;
  instructions: string[];
  starterCode: string;
  expectedOutput: string;
}

export interface CourseDetail {
  slug: string;
  title: string;
  icon: string;
  skills: string[];
  duration: string;
  projects: string;
  shortDesc: string;
  price: string;
  originalPrice: string;
  modules: { title: string; lessons: string[] }[];
  projectList: { title: string; desc: string }[];
  labs?: Lab[];
}

export const siteContent = {
  brand: {
    name: "Skylent Education",
    nameHighlight: "Education",
    subBrand: "Learning, practice and career preparation",
    skillsBrand: "Professional Learning",
    degreeBrand: "",
    tagline: "Professional learning for practical skills.",
    companyName: "Skylent Global Pvt. Ltd.",
    email: "support@skylent.live",
    phone: "",
    address: "",
  },

  // Public navigation is defined in src/components/Navbar.tsx.
  // Kept as an empty stub for import safety only.
  nav: {
    links: [] as { label: string; href: string }[],
    ctaLabel: "Talk to Admissions",
    ctaHref: "/contact",
  },


  hero: {
    badge: "",
    headlineWhite: "Professional learning for ",
    headlineGradient: "practical skills.",
    subtext: "Structured courses across technology, business and digital practice. Learn through lessons, assignments, projects and instructor feedback.",
    primaryCta: { label: "Browse Programs", href: "/programs" },
    secondaryCta: { label: "Contact Admissions", href: "/contact" },
    socialProof: [] as { label: string; value: string }[],
  },

  whyChooseUs: {
    title: "Why Skylent Education",
    subtitle: "A structured, project-based approach to applied learning.",
    items: [
      { icon: "FolderKanban", title: "Applied Projects", desc: "Coursework built around practical projects." },
      { icon: "BookOpen", title: "Structured Curriculum", desc: "Modules, lessons and assessments in sequence." },
      { icon: "Users", title: "Instructor Feedback", desc: "Assignments reviewed by programme instructors." },
      { icon: "Award", title: "Verifiable Certificate", desc: "A certificate with a unique ID anyone can verify." },
    ],
  },

  placementStats: {
    title: "",
    stats: [] as { label: string; value: string; icon: string }[],
  },

  about: {
    title: "About Skylent Education",
    description: "Skylent Education provides structured coursework, assessment workflows and learning records for learners and institutions.",
    pillars: [
      { icon: "Target", title: "Clear structure", desc: "Programmes organised into modules, lessons and assessments." },
      { icon: "TrendingUp", title: "Recorded progress", desc: "Learners can continue from completed coursework." },
      { icon: "Lightbulb", title: "Applied learning", desc: "Assignments and assessments support practical study." },
    ],
  },

  programs: {
    title: "Skills Programs",
    subtitle: "Certification programs built for career-ready professionals",
    stipendHighlight: "",
    items: [] as { title: string; icon: string; skills: string[]; duration: string; projects: string }[],
  },


  degrees: {
    title: "Degree Programs",
    subtitle: "",
    programs: [] as Array<{
      title: string;
      icon: string;
      duration: string;
      highlights: string[];
      desc: string;
      syllabus: { title: string; topics: string[] }[];
      careerOutcomes: string[];
      faqs: { q: string; a: string }[];
    }>,
  },


  // Legacy hardcoded course catalogue removed. All programme data is now
  // sourced from the database via useCourses / useCourseBySlug. This array
  // is retained as an empty stub for backward compatibility of imports.
  courses: [] as CourseDetail[],

  impact: {
    title: "Our Approach",
    stats: [] as { icon: string; value: string; label: string }[],
  },

  outcomes: {
    title: "What You'll Gain",
    items: [
      { icon: "Rocket", title: "Structured coursework", desc: "Follow modules, lessons and learning activities in sequence." },
      { icon: "Award", title: "Verifiable certificate", desc: "Eligible certificates can be checked using a public certificate ID." },
      { icon: "CheckCircle", title: "Recorded progress", desc: "Course activity is stored against the learner account." },
    ],
  },

  testimonials: {
    title: "What Our Students Say",
    items: [] as { text: string; name: string; role: string; photo: string; result: string }[],
  },

  partners: {
    title: "Our Partners",
    logos: [] as { name: string; icon: string }[],
    universityPartners: [] as { name: string; icon: string }[],
  },


  expanding: {
    badge: "",
    title: "",
    subtitle: "",
    programs: [] as { icon: string; title: string; desc: string }[],
  },

  partner: {
    title: "",
    reasons: [
      { icon: "Wrench", title: "Practical Learning Approach", desc: "Our programs prioritize hands-on experience over passive learning, ensuring graduates are job-ready from day one." },
      { icon: "BookMarked", title: "Industry-Relevant Tools", desc: "Curriculum built around the latest technologies and frameworks that employers actively seek." },
      { icon: "Handshake", title: "Flexible Collaboration Model", desc: "We adapt to your institution's needs — from co-branded certifications to full program integration." },
    ],
  },

  cta: {
    title: "Questions about a program?",
    subtitle: "Use the contact form to ask about curriculum, fees or enrolment.",
    buttonLabel: "Contact Skylent",
    buttonHref: "/contact",
  },


  contact: {
    title: "We'd Love to Hear From You",
    subtitle:
      "Have a question, want to partner with us, or just want to say hello? Fill out the form and we'll get back within 24 hours.",
    email: "support@skylent.live",
    phone: "6370044001",
    formFields: {
      name: "Full Name",
      email: "Email Address",
      phone: "Contact Number",
      course: "Course Interest",
      institution: "Institution / Organization",
      message: "Your Message / Query",
    },
    submitLabel: "Send Message",
  },

  footer: {
    copyright: "Skylent Global Pvt. Ltd. All rights reserved.",
  },

  // Legacy student-dashboard demo payload removed. Dashboards read from the
  // database (enrollments, lesson_progress, certificates). Left as an empty
  // stub so any dangling import continues to compile.
  dashboard: {
    student: {
      name: "",
      enrolledCourses: [] as { slug: string; progress: number; currentModule: number; totalModules: number }[],
      certificates: 0,
      completedLessons: 0,
      totalLessons: 0,
    },
  },

  // Legacy admin demo payload removed. Admin.tsx reads real rows from
  // profiles / enrollments / courses. Kept as empty stub for import safety.
  admin: {
    courses: [] as { slug: string; students: number; revenue: string; status: string }[],
  },
};
