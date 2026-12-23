import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import AppLayout from "./components/layout/AppLayout";
import LoadingSkeleton from "./components/ui/LoadingSkeleton";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/projects/Projects"));
const ProjectDetail = lazy(() => import("./pages/projects/ProjectDetail"));
const Activities = lazy(() => import("./pages/activities/Activities"));
const NewActivity = lazy(() => import("./pages/activities/NewActivity"));
const ActivityDetail = lazy(() => import("./pages/activities/ActivityDetail"));
const EditActivity = lazy(() => import("./pages/activities/EditActivity"));
const ReviewQueue = lazy(() => import("./pages/reviews/ReviewQueue"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Reports = lazy(() => import("./pages/reports/Reports"));
const TeamManagement = lazy(() => import("./pages/team/TeamManagement"));
const Settings = lazy(() => import("./pages/Settings"));

function PageFallback() {
  return (
    <div className="py-4" aria-busy="true" aria-label="Loading page">
      <LoadingSkeleton variant="detail" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public authentication routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:projectId" element={<ProjectDetail />} />

            <Route path="/activities" element={<Activities />} />
            <Route path="/activities/new" element={<NewActivity />} />
            <Route path="/activities/:activityId" element={<ActivityDetail />} />
            <Route path="/activities/:activityId/edit" element={<EditActivity />} />

            <Route path="/reviews" element={<ReviewQueue />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/team" element={<TeamManagement />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
