import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import useAuthStore from "./store/authStore";
import useOrganizationStore from "./store/organizationStore";
import useNotificationStore from "./store/notificationStore";
import Layout from "./components/layout/Layout";

// Auth Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

// Main Pages
import Dashboard from "./pages/dashboard/Dashboard";
import Workflows from "./pages/workflows/Workflows";
import WorkflowBuilder from "./pages/workflows/WorkflowBuilder";
import Instances from "./pages/instances/Instances";
import InstanceDetail from "./pages/instances/InstanceDetail";
import Members from "./pages/members/Members";
import Settings from "./pages/settings/Settings";

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="spinner large" />
        <p>Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Public Route wrapper (redirect if already logged in)
function PublicRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="spinner large" />
        <p>Loading...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  const { fetchProfile, isAuthenticated } = useAuthStore();
  const { fetchOrganizations } = useOrganizationStore();
  const { fetchNotifications } = useNotificationStore();
  const { currentOrganization } = useOrganizationStore();

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrganizations();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && currentOrganization?.id) {
      fetchNotifications(currentOrganization.id);
    }
  }, [isAuthenticated, currentOrganization?.id]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Workflows */}
        <Route
          path="/workflows"
          element={
            <ProtectedRoute>
              <Layout>
                <Workflows />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workflows/new"
          element={
            <ProtectedRoute>
              <Layout>
                <WorkflowBuilder />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workflows/:id"
          element={
            <ProtectedRoute>
              <Layout>
                <WorkflowBuilder />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Instances */}
        <Route
          path="/instances"
          element={
            <ProtectedRoute>
              <Layout>
                <Instances />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/instances/:id"
          element={
            <ProtectedRoute>
              <Layout>
                <InstanceDetail />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Members */}
        <Route
          path="/members"
          element={
            <ProtectedRoute>
              <Layout>
                <Members />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Layout>
                <Settings />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Placeholder routes */}
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Layout>
                <div className="placeholder-page">
                  <h2>Calendar</h2>
                  <p>Coming soon...</p>
                </div>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <Layout>
                <div className="placeholder-page">
                  <h2>Reports</h2>
                  <p>Coming soon...</p>
                </div>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Layout>
                <div className="placeholder-page">
                  <h2>Notifications</h2>
                  <p>Coming soon...</p>
                </div>
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
