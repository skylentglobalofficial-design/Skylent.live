import { createBrowserRouter } from "react-router"; // Keeping your requested import
import Index from "@/pages/Index";
import About from "@/pages/About";
import Programs from "@/pages/Programs";
import Workshops from "@/pages/Workshops";
import Contact from "@/pages/Contact";
import CourseDetail from "@/pages/CourseDetail";
import Login from "@/pages/Login";
import RegisterOpen from "@/pages/RegisterOpen";
import AccessDenied from "@/pages/AccessDenied";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import RefundPolicy from "@/pages/RefundPolicy";
import Webinar from "@/pages/Webinar";
import PublicRouteGuard from "@/pages/routes/PublicRouteGuard";
import PrivateRoutes from "@/pages/routes/PrivateRoutes";
import Dashboard from "@/pages/Dashboard";
import AcademicYear from "@/pages/settings/academic-year";
import UserManagementPage from "@/pages/users";
import Classes from "@/pages/academics/Classes";
import ClassDetail from "@/pages/academics/ClassDetail";
import { Subjects } from "@/pages/academics/Subjects";
import Timetable from "@/pages/academics/Timetable";
import Attendance from "@/pages/academics/Attendance";
import Exams from "@/pages/lms/Exams";
import Exam from "../lms/Exam";
import Assignments from "@/pages/lms/Assignments";
import Materials from "@/pages/lms/Materials";
import Marks from "@/pages/lms/Marks";
import ActivityLogs from "@/pages/admin/ActivityLogs";
import GeneralSettings from "@/pages/settings/GeneralSettings";
import RolesPermissions from "@/pages/settings/RolesPermissions";
import PortalContent from "@/pages/settings/PortalContent";
import Fees from "@/pages/finance/Fees";
import Placements from "@/pages/placements/Placements";
import Feedback from "@/pages/lms/Feedback";
import AcademicSetup from "@/pages/academics/AcademicSetup";
import CourseOfferings from "@/pages/academics/CourseOfferings";
import MySubjects from "@/pages/lms/MySubjects";
import MyCourses from "@/pages/lms/MyCourses";
import CertificateCourses from "@/pages/lms/CertificateCourses";
import CourseLearn from "@/pages/lms/CourseLearn";
import MyCertificates from "@/pages/lms/MyCertificates";
import CollegesPage from "@/pages/platform/CollegesPage";
import CollegeDetailPage from "@/pages/platform/CollegeDetailPage";
import PlatformActivityLogs from "@/pages/platform/PlatformActivityLogs";
import PlatformBilling from "@/pages/platform/PlatformBilling";
import PlatformWebinars from "@/pages/platform/PlatformWebinars";
import PlatformPrograms from "@/pages/platform/PlatformPrograms";
import PlatformProgramBuilder from "@/pages/platform/PlatformProgramBuilder";
import WebinarPaymentReturn from "@/pages/WebinarPaymentReturn";
import MyWebinars from "@/pages/lms/MyWebinars";
import MyPrograms from "@/pages/lms/MyPrograms";
import VirtualLabs from "@/pages/lms/VirtualLabs";
import ProgramLearn from "@/pages/lms/ProgramLearn";
import SkylentWalletPage from "@/pages/account/Wallet";
import ResumeBuilderPage from "@/pages/account/ResumeBuilder";
import WalletEbookPage from "@/pages/account/WalletEbook";
import WalletPromptsPage from "@/pages/account/WalletPrompts";
import PlatformWallet from "@/pages/platform/PlatformWallet";
import PurchaseHistory from "@/pages/account/PurchaseHistory";
import LearnerSettings from "@/pages/account/LearnerSettings";
import Blogs from "@/pages/Blogs";
import BlogDetail from "@/pages/BlogDetail";
import PlatformBlogs from "@/pages/platform/PlatformBlogs";
import PlatformBlogEditor from "@/pages/platform/PlatformBlogEditor";
import { AppAnalyticsRoot } from "@/components/GoogleAnalytics";

export const router = createBrowserRouter([
  {
    element: <AppAnalyticsRoot />,
    children: [
      // public routes guarded against logged-in users
      {
        element: <PublicRouteGuard />,
        children: [
          { index: true, element: <Index /> },
          { path: "about", element: <About /> },
          { path: "programs", element: <Programs /> },
          { path: "workshops", element: <Workshops /> },
          { path: "webinars", element: <Webinar /> },
          { path: "webinar", element: <Webinar /> },
          { path: "blogs", element: <Blogs /> },
          { path: "blogs/:slug", element: <BlogDetail /> },
          { path: "webinars/payment/return", element: <WebinarPaymentReturn /> },
          { path: "contact", element: <Contact /> },
          { path: "privacy", element: <PrivacyPolicy /> },
          { path: "terms", element: <TermsOfService /> },
          { path: "refunds", element: <RefundPolicy /> },
          { path: "courses/:slug", element: <CourseDetail /> },
          { path: "login", element: <Login /> },
          { path: "register-open", element: <RegisterOpen /> },
          { path: "signup", element: <RegisterOpen /> },
          { path: "register", element: <RegisterOpen /> },
          { path: "access-denied", element: <AccessDenied /> },
        ],
      },
      // protected routes
      {
        element: <PrivateRoutes />,
        children: [
          { path: "dashboard", element: <Dashboard /> },
          { path: "platform/colleges", element: <CollegesPage /> },
          { path: "platform/colleges/:slug", element: <CollegeDetailPage /> },
          { path: "platform/activity-logs", element: <PlatformActivityLogs /> },
          { path: "platform/billing", element: <PlatformBilling /> },
          { path: "platform/programs", element: <PlatformPrograms /> },
          {
            path: "platform/programs/:id/edit",
            element: <PlatformProgramBuilder />,
          },
          { path: "platform/webinars", element: <PlatformWebinars /> },
          { path: "platform/wallet", element: <PlatformWallet /> },
          { path: "platform/blogs", element: <PlatformBlogs /> },
          { path: "platform/blogs/new", element: <PlatformBlogEditor /> },
          { path: "platform/blogs/:id/edit", element: <PlatformBlogEditor /> },
          { path: "activity-logs", element: <ActivityLogs /> },
          { path: "settings/academic-years", element: <AcademicYear /> },
          { path: "settings/general", element: <GeneralSettings /> },
          { path: "settings/content", element: <PortalContent /> },
          { path: "settings/roles", element: <RolesPermissions /> },
          {
            path: "users/students",
            element: (
              <UserManagementPage
                role="student"
                title="Students"
                description="Create student accounts and place them in a class. Tip: you can also open Classes → Manage students for roster-first enrollment."
              />
            ),
          },
          {
            path: "users/teachers",
            element: (
              <UserManagementPage
                role="teacher"
                title="Teachers"
                description="Manage teaching staff."
              />
            ),
          },
          {
            path: "users/parents",
            element: (
              <UserManagementPage
                role="parent"
                title="Parents"
                description="Manage Parents."
              />
            ),
          },
          {
            path: "users/admins",
            element: (
              <UserManagementPage
                role="admin"
                title="Admins"
                description="Manage Admins."
              />
            ),
          },
          {
            path: "academics/setup",
            element: <AcademicSetup />,
          },
          {
            path: "course-offerings",
            element: <CourseOfferings />,
          },
          {
            path: "classes",
            element: <Classes />,
          },
          {
            path: "classes/:id",
            element: <ClassDetail />,
          },
          {
            path: "subjects",
            element: <Subjects />,
          },
          {
            path: "timetable",
            element: <Timetable />,
          },
          {
            path: "attendance",
            element: <Attendance />,
          },
          {
            path: "lms/my-subjects",
            element: <MySubjects />,
          },
          {
            path: "lms/my-courses",
            element: <MyCourses />,
          },
          {
            path: "lms/certificate-courses",
            element: <CertificateCourses />,
          },
          {
            path: "lms/my-certificates",
            element: <MyCertificates />,
          },
          {
            path: "lms/webinars",
            element: <MyWebinars />,
          },
          {
            path: "lms/programs",
            element: <MyPrograms />,
          },
          {
            path: "lms/virtual-labs",
            element: <VirtualLabs />,
          },
          {
            path: "lms/virtual-labs/:slug",
            element: <VirtualLabs />,
          },
          {
            path: "lms/programs/:slug",
            element: <ProgramLearn />,
          },
          {
            path: "account/wallet",
            element: <SkylentWalletPage />,
          },
          {
            path: "account/wallet/resume",
            element: <ResumeBuilderPage />,
          },
          {
            path: "account/wallet/ebook",
            element: <WalletEbookPage />,
          },
          {
            path: "account/wallet/prompts",
            element: <WalletPromptsPage />,
          },
          {
            path: "account/purchases",
            element: <PurchaseHistory />,
          },
          {
            path: "account/settings",
            element: <LearnerSettings />,
          },
          {
            path: "lms/courses/:courseId/learn",
            element: <CourseLearn />,
          },
          {
            path: "lms/exams",
            element: <Exams />,
          },
          {
            path: "lms/assignments",
            element: <Assignments />,
          },
          {
            path: "lms/materials",
            element: <Materials />,
          },
          {
            path: "lms/marks",
            element: <Marks />,
          },
          {
            path: "lms/feedback",
            element: <Feedback />,
          },
          {
            path: "finance/fees",
            element: <Fees />,
          },
          {
            path: "placements",
            element: <Placements />,
          },
          {
            path: "lms/exams/:id",
            element: <Exam />,
          },
        ],
      },
    ],
  },
]);
