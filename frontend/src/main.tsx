import RootApp from "./RootApp";
import "./i18n";
import { ThemeProvider } from "./ThemeProvider";
import AppLayout from "./AppLayout";
import AdminGuard, { StaffGuard } from "./AdminGuard";
import { NotificationProvider } from "./NotificationProvider";
import "./index.css";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import SignIn from "./pages/auth/signIn";
import SignUp from "./pages/auth/signUp";
import Home from "./pages/home";
import Articles from "./pages/educate/articles";
import AllNotifications from "./pages/noti/NotificationPage";
import Myarticles from "./pages/educate/writer/myarticles";
import FavoritePage from "./pages/educate/articles/favorite";

import VerifyEmail from "./pages/auth/verifyemail";
import ForgotPassword from "./pages/auth/forgotpassword";
import ResetPassword from "./pages/auth/resetpassword";
import Profile from "./pages/auth/usermanagement";
import LoginSuccess from "./pages/auth/login-success";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import NotFoundPage from "./pages/NotFoundPage";
import HealthMainPage from "./pages/healthMainpage";
import HealthAdminDashboard from "./pages/healthAdmin";
import TrainingRequestAdmin from "./components/trainingrequestAdmin/traningRequestAdmin";
import ChronicDiseaseComponent from "./components/Chronicdisease/ChronicDiseaseComponent";
import WaterAdminDashboard from "./pages/waterAdmin";
import LeaderboardAdminDashboard from "./pages/admindashboard/LeaderboardAdminDashboard";

import AllArticles from "./pages/educate/articles/allArticles";

import HealthAdminQuizNew from "./pages/healhQuizAdmin/HealthAdminQuizNew";
import QuizList from "./components/้healthQuiz/ิversion2/QuizList";
import QuizPage from "./pages/HealthQuizPage/QuizPage";

//Admin
import ChatbotAdminPage from "./pages/admindashboard/ChatbotAdminPage";
import ChatbotLayout from "./pages/admindashboard/ChatbotLayout";
import DashboardChatbot from "./pages/admindashboard/Dashboard";
import ChatbotHistory from "./pages/admindashboard/ChatbotHistory";
import UserManage from "./pages/admindashboard/UserManage";
import KeywordAnalytics from "./pages/admindashboard/KeywordAnalytics";

import { WaterGoalProvider } from "./components/waterChart/WaterGoalContext";

import WaterIntakeChartSimply from "./components/waterChart/waterintakechartSimply";
import PrivacyPolicy from "./components/healthstats/PrivacyPolicy";

import PreviewArticle from "./pages/educate/articles/preview";

import ArticleAdminPage from "./pages/admindashboard/ArticleAdminPage";
import CommentAdminPage from "./pages/admindashboard/CommentAdminPade";
import { OtherEdit, AdminEdit } from "./pages/educate/writer/EditVariants";
import { OtherWrite, AdminWrite } from "./pages/educate/writer/WriteVariants";
import ManageTagAndCategory from "./pages/admindashboard/ManageTagAndCategory";
import AuditLog from "./pages/admindashboard/AuditLogPage";

// Define the public routes (for general users)

import CatagorySearch from "./pages/educate/articles/catagorySearch";
import ReadArticle from "./pages/educate/articles/read";
import TrainingRequestForm from "./components/trainingRequest/trainingRequestForm";
import WaterIntakeChart from "./components/waterChart/waterintakechart";
import CustomWaterGoalPage from "./components/waterChart/CustomWaterGoalPage";
import HealthActivity from "./components/HealthActivity";
import LeaderboardPage from "./components/healthme/LeaderboardPage";
import DailyTaskPage from "./pages/dailyTask";
import DailyTaskNew from "./pages/dailyTask/index2";
import HealthSubmissionAdmin from "./components/healthme/HealthSubmissionAdmin";
import HealthLayout from "./components/healthme/HealthLayout";
import SubmissionList from "./components/healthme/HealthSubmissionList";
import HealthStatPage from "./pages/LProfile/indexMain";
import HealthIntro from "./components/healthme/HealthIntro";
import SettingsPage from "./components/healthme/SettingPage";

import UserChatHistoryMain from "./pages/UserHistory/UserhistoryMain";
import ModelManagement from "./pages/admindashboard/ModelManagement";
import KnowledgeBasePage from "./pages/admindashboard/KnowledgeBasePage";
import HealthIntroThai from "./components/healthme/HealthIntroThai";
const userRoutes = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "signin", element: <SignIn /> },
      { path: "signup", element: <SignUp /> },
      { path: "login-success", element: <LoginSuccess /> },
      { path: "articles", element: <Articles /> },
      { path: "favorites", element: <FavoritePage /> },
      { path: "favorites/:articleId", element: <ReadArticle /> },
      { path: "notifications", element: <AllNotifications /> },
      { path: "verify", element: <VerifyEmail /> },
      { path: "forgot-password", element: <ForgotPassword /> },
      { path: "reset-password", element: <ResetPassword /> },
      { path: "profile", element: <Profile /> },
      { path: "training-request", element: <TrainingRequestForm /> },
      { path: "articles/category/:id", element: <CatagorySearch /> },
      { path: "articles/all/", element: <AllArticles /> },
      { path: "chathistory", element: <UserChatHistoryMain /> },
      {
        path: "articles/category/:id/article/:articleId",
        element: <ReadArticle />,
      },

      // Health Section
      { path: "waterintake-chart", element: <WaterIntakeChartSimply /> },
      { path: "waterintake-chart-sim", element: <WaterIntakeChart /> },
      { path: "exercise-tracker", element: <HealthActivity /> },
      { path: "leaderboardNew", element: <LeaderboardPage /> },

      { path: "chronic", element: <ChronicDiseaseComponent /> },

      { path: "healthmainlayout", element: <HealthLayout /> },
      { path: "healthmain", element: <HealthMainPage /> },

      { path: "task&quest", element: <DailyTaskNew /> },

      { path: "quizTest", element: <QuizPage /> },
      { path: "submission", element: <SubmissionList /> },
      { path: "healthstats", element: <HealthStatPage /> },

      { path: "setting-page", element: <SettingsPage /> },

      { path: "health-intro", element: <HealthIntro /> },
      { path: "health-intro-thai", element: <HealthIntroThai /> },

      { path: "water-goal", element: <CustomWaterGoalPage /> },
      { path: "privacy-policy", element: <PrivacyPolicy /> },

      {
        path: "health",
        element: <HealthLayout />,
        children: [
          { path: "task&quest", element: <DailyTaskPage /> },
          { path: "task&questNew", element: <DailyTaskNew /> },
          { path: "quiz", element: <QuizPage /> },
          { path: "quiz-list", element: <QuizList /> },
          { path: "submission", element: <SubmissionList /> },
          { path: "healthstats", element: <HealthStatPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
  { path: "/unauthorized", element: <UnauthorizedPage /> },
];
const staffRoutes = [
  {
    path: "/",
    element: <StaffGuard />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Home /> },
          { path: "articles/write", element: <OtherWrite /> },
          { path: "edit-article/:id", element: <OtherEdit /> },
          { path: "myarticles", element: <Myarticles /> },
        ],
      },
    ],
  },
];

const adminRoutes = [
  {
    path: "/admin/",
    element: <AdminGuard />,
    children: [
      {
        path: "dashboard",
        element: <ChatbotLayout />,
        children: [
          { index: true, element: <DashboardChatbot /> },
          { path: "chatbot", element: <ChatbotAdminPage /> },
          { path: "history", element: <ChatbotHistory /> },
          { path: "docs", element: <KnowledgeBasePage /> },
          { path: "users", element: <UserManage /> },
          { path: "keywords", element: <KeywordAnalytics /> },
          { path: "models", element: <ModelManagement /> },
          { path: "articles", element: <ArticleAdminPage /> },
          { path: "articles/preview/:articleId", element: <PreviewArticle /> },
          { path: "article/write", element: <AdminWrite /> },
          { path: "articles/edit/:id", element: <AdminEdit /> },
          { path: "comments", element: <CommentAdminPage /> },
          { path: "category&tag", element: <ManageTagAndCategory /> },
          { path: "audit-log", element: <AuditLog /> },
          { path: "quest", element: <HealthAdminDashboard /> },
          { path: "quiz", element: <HealthAdminQuizNew /> },
          { path: "users", element: <UserManage /> },
          { path: "request", element: <TrainingRequestAdmin /> },
          { path: "submission", element: <HealthSubmissionAdmin /> },
          { path: "water-dashboard", element: <WaterAdminDashboard /> },
          { path: "point", element: <LeaderboardAdminDashboard /> }
        ],
      },
    ],
  },
];

const router = createBrowserRouter([
  ...userRoutes,
  ...staffRoutes,
  ...adminRoutes,
]);

export { router };

ReactDOM.createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <NotificationProvider>
      <WaterGoalProvider>
        <RootApp />
        <RouterProvider router={router} />
      </WaterGoalProvider>
    </NotificationProvider>
  </ThemeProvider>
);
