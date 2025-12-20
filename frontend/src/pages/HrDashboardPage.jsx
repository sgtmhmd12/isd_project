import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { decodeJWT, getUserRole } from "../utils/auth";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";

import LogoutButton from "../components/LogoutButton";
import StatCardsHR from "../components/StatCardsHR";
import AttendanceSummaryCard from "../components/AttendanceSummaryCard";
import AllPayrollSummary from "../components/AllPayrollSummary";
import EmployeeTable from "../components/EmployeeTable";
import AllAttendanceTable from "../components/AllAttendanceTable";
import PayrollSummaryCard from "../components/PayrollSummaryCard";
import EmployeePreviewCard from "../components/EmployeePreviewCard";
import LeavePreviewCard from "../components/LeavePreviewCard";
import AttendanceDistributionChartCard from "../components/AttendanceDistributionChartCard";
import AddEmployeeModal from "../components/AddEmployeeModal";
import LeaveRequestsPage from "../pages/LeaveRequestsPage";

export default function HrDashboardPage() {
  const [email, setEmail] = useState("");
  const [view, setView] = useState("stats");
  const [viewHistory, setViewHistory] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(sessionStorage.getItem("selectedEmail") || "");
  const [showAddModal, setShowAddModal] = useState(false);
  const [refreshEmployees, setRefreshEmployees] = useState(false);
  const [employees, setEmployees] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = getUserRole();
    const decoded = decodeJWT(token);

    if (!token || !decoded || role !== "hr") {
      console.warn("Invalid token or non-HR role, redirecting.");
      navigate("/");
    } else {
      setEmail(decoded.sub);
    }

    fetch("http://localhost:5000/hr/employees", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setEmployees(data);
        if (!selectedEmail && data.length > 0) {
          setSelectedEmail(data[0].email);
          sessionStorage.setItem("selectedEmail", data[0].email);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch employees", err);
      });
  }, [navigate]);

  const goToView = (newView) => {
    setViewHistory((prev) => [...prev, view]);
    setView(newView);
  };

  const handleSelectEmail = (email) => {
    navigate(`/hr/employees/${encodeURIComponent(email)}`, {
      state: { from: "/hr-dashboard" }, 
    });
  };

  const renderContent = () => {
    switch (view) {
      case "stats":
        return (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              <StatCardsHR />
            </div>
            <div className="xl:col-span-3 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[320px]">
              <div className="h-full bg-white/80 backdrop-blur rounded-2xl shadow p-6">
                <EmployeePreviewCard />
              </div>
              <div className="h-full bg-white/80 backdrop-blur rounded-2xl shadow p-6">
                <h3 className="text-xl font-semibold text-sky-800 mb-4">Today's Attendance Distribution</h3>
                <AttendanceDistributionChartCard />
              </div>
            </div>
            <div className="xl:col-span-3 bg-white/80 backdrop-blur rounded-2xl shadow p-6">
              <LeavePreviewCard />
            </div>
          </div>
        );
      case "attendance":
        return (
          <div className="space-y-4">
            {!selectedEmail ? (
              <>
                
                <AllAttendanceTable onSelectEmail={setSelectedEmail} />
              </>
            ) : (
              <>
                
                <AttendanceSummaryCard email={selectedEmail} />
              </>
            )}
          </div>
        );
      case "payroll":
        return selectedEmail ? (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-700">
                Viewing payroll for: <span className="font-medium text-sky-700">{selectedEmail}</span>
              </p>
             
            </div>
            <PayrollSummaryCard email={selectedEmail} />
          </>
        ) : (
          <AllPayrollSummary onSelectEmail={(email) => setSelectedEmail(email)} />
        );
      case "employees":
        return (
          <>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-sky-500 to-indigo-600 text-white px-4 py-2 rounded-xl hover:from-sky-600 hover:to-indigo-700 shadow-md"
              >
                + Add Employee
              </button>
            </div>
            <EmployeeTable onSelect={handleSelectEmail} key={refreshEmployees ? "refresh" : "normal"} />
          </>
        );
      case "leaves":
        return <LeaveRequestsPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50 relative">
      {/* Sidebar */}
      <aside className="w-64 h-screen sticky top-0 bg-white/90 backdrop-blur border-r border-blue-100 shadow-md p-6 space-y-6 rounded-r-3xl flex flex-col">
        <div className="flex flex-col space-y-2">
          <h2 className="text-2xl font-bold text-sky-700">HR Dashboard</h2>
          <p className="text-sm text-gray-600 break-all">Logged in as: {email}</p>
        </div>

        <button
          onClick={() => {
            goToView("employees");
            setShowAddModal(true);
          }}
          className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-500 text-white hover:from-teal-600 hover:to-indigo-600 transition-all shadow-md text-sm font-semibold"
        >
          + Add Employee
        </button>

       <nav className="flex-1 space-y-2 mt-2">
  {["stats", "attendance", "payroll", "employees", "leaves"].map((key) => (
    <button
      key={key}
      onClick={() => goToView(key)}
      className={`w-full text-left px-4 py-2 rounded-xl transition-all font-medium text-sm tracking-wide capitalize ${
        view === key
          ? "bg-sky-600 text-white shadow"
          : "bg-sky-50 text-sky-800 hover:bg-sky-100"
      }`}
    >
      {key.replace("-", " ")}
    </button>
  ))}

  {/* ✅ AI CV Analyzer – ROUTE BASED */}
  <button
    onClick={() => navigate("/hr/cv-analyzer")}
    className="w-full text-left px-4 py-2 rounded-xl transition-all font-medium text-sm tracking-wide
               bg-purple-50 text-purple-800 hover:bg-purple-100"
  >
    🧠 AI CV Analyzer
  </button>
</nav>


        <div className="pt-2">
          <LogoutButton />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 space-y-8 overflow-y-auto relative">
        {/* Back Button */}
        {viewHistory.length > 0 && (
          <div className="flex justify-start">
            <button
              onClick={() => {
                const lastView = viewHistory[viewHistory.length - 1];
                setViewHistory((prev) => prev.slice(0, -1));
                setView(lastView);
                setSelectedEmail("");
              }}
              className="mb-2 px-4 py-2 bg-white text-sky-700 border border-sky-200 rounded-xl shadow-sm hover:bg-sky-100 transition-all text-sm font-medium"
            >
              ← Back
            </button>
          </div>
        )}

        <h1 className="text-3xl font-bold text-sky-800 capitalize tracking-tight">
          {view.replace("-", " ")} View
        </h1>

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Add Employee Modal */}
      {showAddModal && (
        <AddEmployeeModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            toast.success("Employee added successfully!");
            setRefreshEmployees((prev) => !prev);
            setShowAddModal(false);
          }}
        />
      )}
    </div>
  );
}
