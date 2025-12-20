import { Routes, Route, Navigate } from "react-router-dom"; // ✅ add Navigate here
import Login from "./pages/LoginPage";
import DashboardEmployee from "./pages/DashboardEmployee";
import HrDashboard from "./pages/HrDashboardPage";
import PrivateHRRoute from "./auth/PrivateHRRoute";
import LeaveRequestsPage from "./pages/LeaveRequestsPage";
import EmployeeTable from "./components/EmployeeTable";
import EmployeeDetailPage from "./pages/EmployeeDetailPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ChangeExpiredPasswordPage from "./pages/ChangeExpiredPasswordPage";
import CVAnalyzerPage from "./pages/cvAnalyzerPage";


import { Toaster } from "react-hot-toast";
export default function App() {
  return (
    <>
      {/* Global toast container */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontSize: "0.875rem",
            fontWeight: 500,
            borderRadius: "0.75rem",
            background: "#fff",
            color: "#1e293b",
            boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
          },
          success: {
            iconTheme: {
              primary: "#10b981",
              secondary: "#ecfdf5",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#fef2f2",
            },
          },
        }}
      />

<Routes>
  <Route path="/" element={<Navigate to="/login" replace />} />
  <Route path="/login" element={<Login />} />
  <Route path="/dashboard-employee" element={<DashboardEmployee />} />
  <Route path="/hr/leave-requests" element={<LeaveRequestsPage />} />
  <Route path="/hr/employees" element={<EmployeeTable />} />
  <Route path="/hr/employees/:email" element={<EmployeeDetailPage />} />
  <Route path="/reset-password" element={<ResetPasswordPage />} />
  <Route path="/change-expired-password" element={<ChangeExpiredPasswordPage />} />
  <Route path="/hr/cv-analyzer" element={ <PrivateHRRoute><CVAnalyzerPage /> </PrivateHRRoute> }/>
  <Route path="/hr-dashboard" element={ <PrivateHRRoute><HrDashboard /></PrivateHRRoute>}/>
</Routes>
    </>
  );
}