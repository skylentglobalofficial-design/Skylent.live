import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface DBPricingPlan {
  id: string;
  course_id: string;
  plan_name: string;
  price: number;
  original_price: number | null;
  features: string[];
  is_popular: boolean;
  show_on_catalog?: boolean;
  sort_order: number;
  included_item_ids?: string[];
}

export interface DBCourse {
  id: string;
  slug: string;
  title: string;
  short_desc: string | null;
  description: string | null;
  icon: string;
  price: string;
  original_price: string;
  duration: string;
  projects: string;
  skills: string[];
  status: string;
  thumbnail_url: string | null;
  category: string;
  modules: DBModule[];
  labs: DBLab[];
  pricing_plans: DBPricingPlan[];
  starting_price: number | null;
  preview_video_url?: string | null;
  preview_lesson_title?: string | null;
  dynamicStatus: "live" | "ready" | "draft";
  /** Overview bullets from Super Admin */
  highlights?: string[];
  certificate?: {
    title?: string;
    description?: string;
    highlights?: string[];
  } | null;
}

export interface PublicProgramApi {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  description: string | null;
  icon: string;
  duration: string | null;
  projects: string | null;
  skills: string[];
  status: string;
  category: string;
  thumbnailUrl: string | null;
  startingPrice: number | null;
  previewVideoUrl?: string | null;
  previewLessonTitle?: string | null;
  curriculum?: {
    id?: string;
    title: string;
    locked?: boolean;
    lessons?: Array<string | {
      title?: string;
      description?: string;
      videoUrl?: string;
      resourceUrl?: string;
      duration?: string;
      links?: { label?: string; url: string }[];
    }>;
    kind?: string;
    description?: string;
    instructions?: string;
    resourceUrl?: string;
    videoUrl?: string;
    duration?: string;
    dueDate?: string;
    maxMarks?: number;
    questions?: Array<{
      prompt: string;
      options?: string[];
      correctAnswer?: string;
    }>;
    timeLimit?: number;
    passingScore?: number;
    maxAttempts?: number;
  }[] | null;
  certificate?: {
    title?: string;
    description?: string;
    highlights?: string[];
  } | null;
  pricingPlans?: {
    planName: string;
    price: number;
    originalPrice?: number | null;
    features?: string[];
    isPopular?: boolean;
    showOnCatalog?: boolean;
    includedItemIds?: string[];
  }[] | null;
  highlights?: string[];
}

export interface DBModule {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  kind?: string;
  locked?: boolean;
  description?: string | null;
  instructions?: string | null;
  resource_url?: string | null;
  video_url?: string | null;
  due_date?: string | null;
  duration?: string | null;
  time_limit?: number | null;
  passing_score?: number | null;
  max_attempts?: number | null;
  max_marks?: number | null;
  questions?: DBQuizQuestion[];
  lessons: DBLesson[];
  quizzes: DBQuiz[];
  assignments: DBAssignment[];
}

export function isLearningModule(mod: Pick<DBModule, "kind">) {
  return !mod.kind || mod.kind === "module";
}

export function countLearningModules(modules: DBModule[] | undefined) {
  return (modules ?? []).filter(isLearningModule).length;
}

export interface DBLesson {
  id: string;
  module_id: string;
  title: string;
  video_url: string | null;
  content: string | null;
  ppt_url: string | null;
  sort_order: number;
  quizzes: DBQuiz[];
}

export interface DBLab {
  id: string;
  course_id: string;
  module_id: string | null;
  auto_generated?: boolean;
  title: string;
  description: string | null;
  instructions: string | null;
  default_code: string;
  expected_output: string;
  sort_order: number;
  lab_type?: "guided" | "external" | "code" | null;
  launch_url?: string | null;
  launch_mode?: "none" | "direct" | "api" | null;
  provider?: "external" | "generic_api" | null;
  provider_lab_id?: string | null;
  estimated_minutes?: number | null;
  status?: "draft" | "published" | "archived" | null;
}

export interface DBQuiz {
  id: string;
  module_id: string;
  lesson_id: string | null;
  question: string;
  options: string[];
  sort_order: number;
}

export interface DBQuizQuestion {
  prompt: string;
  options: string[];
  correctAnswer?: string;
}

export interface DBAssignment {
  id: string;
  module_id: string;
  title: string;
  description: string | null;
  sort_order: number;
}

const DEFAULT_COURSES: DBCourse[] = [
  {
    id: "c1",
    slug: "full-stack-web-development",
    title: "Full Stack Web Development",
    short_desc: "Master modern web development with React, Node.js, TypeScript and cloud database systems.",
    description: "Comprehensive hands-on training covering frontend UI engineering, backend microservices, authentication, API design and cloud deployment.",
    icon: "Code2",
    price: "₹14,999",
    original_price: "₹24,999",
    duration: "12 weeks",
    projects: "4 Industry Projects",
    skills: ["React", "TypeScript", "Node.js", "Express", "PostgreSQL", "Docker"],
    status: "published",
    thumbnail_url: null,
    category: "professional",
    modules: [
      {
        id: "m1",
        course_id: "c1",
        title: "Frontend Foundations & Component Systems",
        sort_order: 1,
        lessons: [
          { id: "l1", module_id: "m1", title: "React 19 & Component Architecture", video_url: null, content: "Learn modern React patterns...", ppt_url: null, sort_order: 1, quizzes: [] },
          { id: "l2", module_id: "m1", title: "TypeScript State Management & Hooks", video_url: null, content: "Type safe state management...", ppt_url: null, sort_order: 2, quizzes: [] },
        ],
        quizzes: [],
        assignments: [{ id: "a1", module_id: "m1", title: "Build an LMS Component Library", description: "Design a reusable UI design system", sort_order: 1 }],
      },
      {
        id: "m2",
        course_id: "c1",
        title: "Backend Microservices & Database Architecture",
        sort_order: 2,
        lessons: [
          { id: "l3", module_id: "m2", title: "Express REST API & Prisma Integration", video_url: null, content: "Database models and queries...", ppt_url: null, sort_order: 1, quizzes: [] },
        ],
        quizzes: [],
        assignments: [],
      },
    ],
    labs: [],
    pricing_plans: [
      { id: "p1", course_id: "c1", plan_name: "Self-Paced Learning", price: 9999, original_price: 14999, features: ["Full Course Access", "Certificate on Completion", "Code Exercises"], is_popular: false, show_on_catalog: true, sort_order: 1 },
      { id: "p2", course_id: "c1", plan_name: "Pro Mentorship", price: 14999, original_price: 24999, features: ["Everything in Self-Paced", "Instructor Review", "Dedicated Lab Access"], is_popular: true, sort_order: 2 },
    ],
    starting_price: 9999,
    dynamicStatus: "live",
  },
  {
    id: "c2",
    slug: "cloud-devops-engineering",
    title: "Cloud & DevOps Engineering",
    short_desc: "Learn containerization, CI/CD pipelines, Kubernetes orchestration and infrastructure as code.",
    description: "Practice real-world cloud deployment workflows using Docker, GitHub Actions, AWS and Kubernetes.",
    icon: "Server",
    price: "₹16,499",
    original_price: "₹27,999",
    duration: "10 weeks",
    projects: "3 Cloud Projects",
    skills: ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD"],
    status: "published",
    thumbnail_url: null,
    category: "professional",
    modules: [],
    labs: [],
    pricing_plans: [
      { id: "p3", course_id: "c2", plan_name: "Standard Track", price: 12999, original_price: 19999, features: ["Course Content", "Cloud Labs", "Certificate"], is_popular: true, show_on_catalog: true, sort_order: 1 },
    ],
    starting_price: 12999,
    dynamicStatus: "ready",
  },
  {
    id: "c3",
    slug: "data-science-machine-learning",
    title: "Data Science & Applied ML",
    short_desc: "Build predictive models with Python, Pandas, Scikit-Learn and neural network architectures.",
    description: "Analyze complex datasets, build machine learning models, and deploy AI services to production.",
    icon: "LineChart",
    price: "₹18,999",
    original_price: "₹29,999",
    duration: "14 weeks",
    projects: "5 ML Models",
    skills: ["Python", "Pandas", "Scikit-Learn", "PyTorch", "SQL"],
    status: "published",
    thumbnail_url: null,
    category: "skill",
    modules: [],
    labs: [],
    pricing_plans: [],
    starting_price: 18999,
    dynamicStatus: "live",
  },
];

async function fetchCourses(): Promise<DBCourse[]> {
  try {
    const res = await api.get("/public/programs");
    if (Array.isArray(res.data)) {
      return res.data.map(toCourse);
    }
  } catch {
    return DEFAULT_COURSES;
  }
  return [];
}

function curriculumToModules(
  courseId: string,
  curriculum: PublicProgramApi["curriculum"]
): DBModule[] | null {
  if (!curriculum || !Array.isArray(curriculum) || curriculum.length === 0) {
    return null;
  }
  return curriculum.map((mod, index) => {
    const moduleId = mod.id || `${courseId}-m${index + 1}`;
    const rawLessons = Array.isArray(mod.lessons) ? mod.lessons : [];
    const lessons: DBLesson[] = rawLessons.map((raw, lessonIndex) => {
      if (typeof raw === "string") {
        return lesson(
          moduleId,
          `${moduleId}-lesson-${lessonIndex + 1}`,
          raw,
          lessonIndex + 1
        );
      }
      const title = String(raw?.title || `Lesson ${lessonIndex + 1}`);
      const base = lesson(
        moduleId,
        `${moduleId}-lesson-${lessonIndex + 1}`,
        title,
        lessonIndex + 1
      );
      return {
        ...base,
        video_url: raw?.videoUrl?.trim() || null,
        content: raw?.description?.trim() || null,
        ppt_url: raw?.resourceUrl?.trim() || null,
      };
    });

    return {
      id: moduleId,
      course_id: courseId,
      title: mod.title,
      sort_order: index + 1,
      kind: mod.kind || "module",
      locked: Boolean(mod.locked),
      description: mod.description || null,
      instructions: mod.instructions || null,
      resource_url: mod.resourceUrl?.trim() || null,
      video_url: mod.videoUrl?.trim() || null,
      due_date: mod.dueDate || null,
      duration: mod.duration || null,
      time_limit: mod.timeLimit ?? null,
      passing_score: mod.passingScore ?? null,
      max_attempts: mod.maxAttempts ?? null,
      max_marks: mod.maxMarks ?? null,
      lessons,
      questions: (mod.questions || []).map((question) => ({
        prompt: question.prompt,
        options: question.options || [],
        correctAnswer: question.correctAnswer,
      })),
      quizzes: [],
      assignments: [],
    };
  });
}

function plansFromApi(
  courseId: string,
  plans: PublicProgramApi["pricingPlans"]
): DBPricingPlan[] {
  if (!plans || !Array.isArray(plans) || plans.length === 0) return [];
  return plans.map((plan, index) => ({
    id: `${courseId}-plan-${index + 1}`,
    course_id: courseId,
    plan_name: plan.planName,
    price: plan.price,
    original_price: plan.originalPrice ?? null,
    features: plan.features ?? [],
    is_popular: Boolean(plan.isPopular),
    show_on_catalog: Boolean(plan.showOnCatalog),
    sort_order: index + 1,
    included_item_ids: Array.isArray(plan.includedItemIds)
      ? plan.includedItemIds
      : undefined,
  }));
}

export function toCourse(program: PublicProgramApi): DBCourse {
  const fromDb = curriculumToModules(program.id, program.curriculum);
  const modules = fromDb ?? modulesForProgram(program.slug, program.id);
  const pricing_plans = plansFromApi(program.id, program.pricingPlans);

  return {
    id: program.id,
    slug: program.slug,
    title: program.title,
    short_desc: program.shortDesc,
    description: program.description,
    icon: program.icon || "BookOpen",
    price:
      typeof program.startingPrice === "number"
        ? `₹${program.startingPrice.toLocaleString("en-IN")}`
        : "",
    original_price: "",
    duration: program.duration || "See details",
    projects: program.projects || "",
    skills: program.skills || [],
    status: program.status,
    thumbnail_url: program.thumbnailUrl,
    category: program.category,
    modules,
    labs: [],
    pricing_plans,
    starting_price: program.startingPrice,
    preview_video_url: program.previewVideoUrl ?? null,
    preview_lesson_title: program.previewLessonTitle ?? null,
    dynamicStatus: program.status === "published" ? "live" : "draft",
    highlights: program.highlights ?? [],
    certificate: program.certificate ?? null,
  };
}

function lesson(moduleId: string, id: string, title: string, sortOrder: number): DBLesson {
  return {
    id,
    module_id: moduleId,
    title,
    video_url: null,
    content: null,
    ppt_url: null,
    sort_order: sortOrder,
    quizzes: [],
  };
}

function moduleTemplate(
  courseId: string,
  slug: string,
  sortOrder: number,
  title: string,
  lessons: string[]
): DBModule {
  const moduleId = `${courseId}-${slug}`;
  return {
    id: moduleId,
    course_id: courseId,
    title,
    sort_order: sortOrder,
    lessons: lessons.map((lessonTitle, index) =>
      lesson(moduleId, `${moduleId}-lesson-${index + 1}`, lessonTitle, index + 1)
    ),
    quizzes: [],
    assignments: [],
  };
}

function modulesForProgram(slug: string, courseId: string): DBModule[] {
  if (slug === "cloud-devops-engineering") {
    return [
      moduleTemplate(courseId, "cloud-foundations", 1, "Cloud Foundations & Linux Workflow", [
        "Cloud computing models and deployment patterns",
        "Linux command line and server access basics",
        "Networking, DNS, ports and environment setup",
      ]),
      moduleTemplate(courseId, "containers", 2, "Docker & Containerization", [
        "Docker images, containers and registries",
        "Docker Compose for local service orchestration",
        "Container logs, volumes and debugging workflow",
      ]),
      moduleTemplate(courseId, "ci-cd", 3, "CI/CD and Release Automation", [
        "Git branching and pull request release flow",
        "GitHub Actions pipelines for build and test",
        "Environment variables and deployment secrets",
      ]),
      moduleTemplate(courseId, "kubernetes", 4, "Kubernetes & Infrastructure as Code", [
        "Pods, services, deployments and scaling basics",
        "Terraform fundamentals for cloud infrastructure",
        "Monitoring, rollback and production readiness",
      ]),
    ];
  }

  if (slug === "data-science-machine-learning") {
    return [
      moduleTemplate(courseId, "python-data", 1, "Python, Data Cleaning & Analysis", [
        "Python notebooks and data workflow setup",
        "NumPy and Pandas for tabular data analysis",
        "Cleaning missing values, outliers and messy datasets",
      ]),
      moduleTemplate(courseId, "visualization", 2, "Statistics & Data Visualization", [
        "Descriptive statistics for real datasets",
        "Charts, trends and exploratory analysis",
        "Feature relationships and data storytelling",
      ]),
      moduleTemplate(courseId, "machine-learning", 3, "Machine Learning Models", [
        "Regression and classification model basics",
        "Training, validation and model evaluation",
        "Scikit-Learn pipelines and practical tuning",
      ]),
      moduleTemplate(courseId, "applied-ml", 4, "Applied ML & Deployment Basics", [
        "Model packaging and prediction APIs",
        "Intro to neural networks and PyTorch workflow",
        "Portfolio project and model documentation",
      ]),
    ];
  }

  if (slug === "full-stack-web-development") {
    return [
      moduleTemplate(courseId, "frontend", 1, "Frontend Foundations & Component Systems", [
        "React component architecture and routing",
        "TypeScript props, state and hooks",
        "Reusable UI patterns for production apps",
      ]),
      moduleTemplate(courseId, "backend", 2, "Backend APIs & Database Architecture", [
        "Express REST API structure",
        "Prisma models, migrations and queries",
        "Authentication, validation and error handling",
      ]),
      moduleTemplate(courseId, "deployment", 3, "Deployment & Project Delivery", [
        "Dockerized local development workflow",
        "Frontend and backend environment setup",
        "Production deployment and release checklist",
      ]),
    ];
  }

  return [];
}

export function useCourses() {
  return useQuery({
    queryKey: ["courses"],
    queryFn: fetchCourses,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    retryDelay: 2000,
  });
}

export function useCourseBySlug(slug: string | undefined) {
  const query = useQuery({
    queryKey: ["course", slug],
    queryFn: async () => {
      const response = await api.get(
        `/public/programs/${encodeURIComponent(slug || "")}`
      );
      return toCourse(response.data as PublicProgramApi);
    },
    enabled: Boolean(slug),
    // Preview tokens and selections can change from Super Admin, so refresh
    // the detail whenever this page is opened instead of reusing the catalogue cache.
    staleTime: 0,
    refetchOnMount: "always",
    retry: 1,
  });
  const { data, isLoading, isError, ...rest } = query;
  return {
    course: data,
    isLoading,
    isError,
    ...rest,
  };
}

export function useCoursesByCategory(category: "professional" | "skill") {
  const { data: courses, ...rest } = useCourses();
  const filtered = courses?.filter((c) => c.category === category) ?? [];
  return { courses: filtered, ...rest };
}

export function formatPrice(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
