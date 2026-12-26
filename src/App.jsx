import { lazy, Suspense } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import Signup from "./pages/Signup/Signup";
import Login from "./pages/Login/Login";
import AppLayout from "./layouts/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Landing from "./pages/Landing/Landing";
import Skeleton from "./components/Skeleton";

const ForgotPassword = lazy(() => import("./pages/ForgotPassword/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword/ResetPassword"));
const Welcome = lazy(() => import("./pages/Welcome/Welcome"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const RequiredProfile = lazy(() => import("./pages/RequiredProfile/RequiredProfile"));
const MyProjects = lazy(() => import("./pages/MyProjects/MyProjects"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails/ProjectDetails"));
const CreateProject = lazy(() => import("./pages/CreateProject/CreateProject"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const DiscoverProjects = lazy(() => import("./pages/DiscoverProjects/DiscoverProjects"));
const FindCollaborators = lazy(() => import("./pages/FindCollaborators/FindCollaborators"));
const RequestRole = lazy(() => import("./pages/RequestRole/RequestRole"));
const RoleRequest = lazy(() => import("./pages/RoleRequest/RoleRequest"));
const JoinRequests = lazy(() => import("./pages/JoinRequests/JoinRequests"));
const InvitationDetails = lazy(() => import("./pages/InvitationDetails/InvitationDetails"));
const ReviewCommitment = lazy(() => import("./pages/ReviewCommitment/ReviewCommitment"));
const ProjectWorkspace = lazy(() => import("./pages/ProjectWorkspace/ProjectWorkspace"));
const WorkspaceOverview = lazy(() => import("./pages/ProjectWorkspace/screens/WorkspaceOverview/WorkspaceOverview"));
const TeamHealth = lazy(() => import("./pages/ProjectWorkspace/screens/TeamHealth/TeamHealth"));
const Tasks = lazy(() => import("./pages/ProjectWorkspace/screens/Tasks/Tasks"));
const CreateTask = lazy(() => import("./pages/ProjectWorkspace/screens/CreateTask/CreateTask"));
const TaskDetail = lazy(() => import("./pages/ProjectWorkspace/screens/TaskDetail/TaskDetail"));
const ReassignTask = lazy(() => import("./pages/ProjectWorkspace/screens/ReassignTask/ReassignTask"));
const Team = lazy(() => import("./pages/ProjectWorkspace/screens/Team/Team"));
const ReleaseRole = lazy(() => import("./pages/ProjectWorkspace/screens/ReleaseRole/ReleaseRole"));
const Reminders = lazy(() => import("./pages/ProjectWorkspace/screens/Reminders/Reminders"));
const ProjectUpdates = lazy(() => import("./pages/ProjectWorkspace/screens/ProjectUpdates/ProjectUpdates"));
const Milestones = lazy(() => import("./pages/ProjectWorkspace/screens/Milestones/Milestones"));
const Settings = lazy(() => import("./pages/Settings/Settings"));
const HelpContact = lazy(() => import("./pages/Settings/HelpContact/HelpContact"));
const ProjectBilling = lazy(() => import("./pages/Settings/ProjectBilling"));
const PaymentHistory = lazy(() => import("./pages/Settings/PaymentHistory"));
const PaymentReceipt = lazy(() => import("./pages/Settings/PaymentReceipt"));
const SharingPrivacy = lazy(() => import("./pages/SharingPrivacy/SharingPrivacy"));
const AccountDeletion = lazy(() => import("./pages/Settings/AccountDeletion"));
const Notifications = lazy(() => import("./pages/Notifications/Notifications"));
const ProjectCompletion = lazy(() => import("./pages/ProjectWorkspace/screens/ProjectCompletion/ProjectCompletion"));
const ContributionSummary = lazy(() => import("./pages/ProjectWorkspace/screens/ContributionSummary/ContributionSummary"));
const TeammateConfirmation = lazy(() => import("./pages/ProjectWorkspace/screens/TeammateConfirmation/TeammateConfirmation"));
const PrivateProjectPage = lazy(() => import("./pages/ProjectWorkspace/screens/PrivateProjectPage/PrivateProjectPage"));
const Checkout = lazy(() => import("./pages/Checkout/Checkout"));

function App() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/profile/setup" element={<RequiredProfile />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/projects/:id/checkout" element={<Checkout />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/discover" element={<DiscoverProjects />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/projects" element={<MyProjects />} />
          <Route path="/projects/new" element={<CreateProject />} />
          <Route path="/projects/:id/edit" element={<CreateProject />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/help-contact" element={<HelpContact />} />
          <Route path="/settings/billing" element={<ProjectBilling />} />
          <Route path="/settings/billing/history" element={<PaymentHistory />} />
          <Route
            path="/settings/billing/receipts/:id"
            element={<PaymentReceipt />}
          />
          <Route path="/notifications" element={<Notifications />} />
          <Route
            path="/sharing-privacy"
            element={<Navigate to="/projects" replace />}
          />
          <Route
            path="/settings/account-deletion"
            element={<AccountDeletion />}
          />
          <Route path="/projects/:id" element={<ProjectDetails />} />
          <Route path="/collaborators" element={<FindCollaborators />} />
          <Route
            path="/projects/:projectId/request-role"
            element={<RequestRole />}
          />
          <Route path="/role-requests/:requestId" element={<RoleRequest />} />
          <Route
            path="/projects/:projectId/join-requests"
            element={<JoinRequests />}
          />
          <Route
            path="/invitations/:invitationId"
            element={<InvitationDetails />}
          />
          <Route
            path="/invitations/:invitationId/commitment"
            element={<ReviewCommitment />}
          />
          <Route
            path="/projects/:projectId/workspace"
            element={<ProjectWorkspace />}
          >
            <Route index element={<WorkspaceOverview />} />
            <Route path="team-health" element={<TeamHealth />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/new" element={<CreateTask />} />
            <Route path="tasks/:taskId" element={<TaskDetail />} />
            <Route path="tasks/:taskId/reassign" element={<ReassignTask />} />
            <Route path="team" element={<Team />} />
            <Route path="team/release-role" element={<ReleaseRole />} />
            <Route path="contributions" element={<ContributionSummary />} />
            <Route
              path="contributions/review/:member"
              element={<TeammateConfirmation />}
            />
            <Route path="completion" element={<ProjectCompletion />} />
            <Route path="milestones" element={<Milestones />} />
            <Route path="updates" element={<ProjectUpdates />} />
            <Route path="reminders" element={<Reminders />} />
            <Route path="sharing-privacy" element={<SharingPrivacy />} />
          </Route>

          <Route path="/projects/:projectId/page" element={<ProjectWorkspace />}>
            <Route index element={<PrivateProjectPage />} />
          </Route>
        </Route>
        <Route path="/projects/:id" element={<ProjectDetails />} />
      </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
