import { useEffect, useState, useRef } from "react";
import { jwtDecode } from "jwt-decode";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";

import PunchControl from "../components/PunchControl";
import WorkTimeline from "../components/WorkTimeline";
import StatsCards from "../components/StatsCards";
import LeaveSummaryCard from "../components/LeaveSummaryCard";
import LeaveRequestCard from "../components/LeaveRequestCard";
import LeaveHistoryTable from "../components/LeaveHistoryTable";
import WorkChart from "../components/WorkChart";
import AttendanceTable from "../components/AttendanceTable";
import ChangePasswordModal from "../components/ChangePasswordModal";
import LogoutButton from "../components/LogoutButton";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { exportToCSV } from "../utils/csvExport";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";

export default function DashboardEmployee() {
  const [email, setEmail] = useState("");
  const [summary, setSummary] = useState(null);
  const [worked, setWorked] = useState(null);
  const [view, setView] = useState(() => localStorage.getItem("employeeView") || "overview");
  const [viewHistory, setViewHistory] = useState([]);
  const [period, setPeriod] = useState("week");
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      setEmail(decoded?.sub || "");
    }
  }, []);

  useEffect(() => {
    setProfileOpen(false);
  }, [view]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const goToView = (newView) => {
    setViewHistory((prev) => [...prev, view]);
    setView(newView);
    localStorage.setItem("employeeView", newView);
  };

  const checkAndRedirect401 = (res) => {
    if (res.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
  };

  const fetchSummary = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/employee/today-summary", {
        headers: { Authorization: `Bearer ${token}` },
      });
      checkAndRedirect401(res);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to load summary");
      setSummary(data);
      if (data.worked_hours) {
        const [h, m] = data.worked_hours.split(":").map(Number);
        setWorked(+(h + m / 60).toFixed(1));
      }
    } catch (err) {
      console.error(err.message);
      toast.error("Failed to load today's summary.");
    }
  };

  const fetchAttendanceHistory = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/employee/attendance/history?period=${period}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      checkAndRedirect401(res);
      const data = await res.json();
      setAttendanceRecords(data);
    } catch (err) {
      console.error(err.message);
      toast.error("Failed to load attendance records.");
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchAttendanceHistory();
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchAttendanceHistory();
  }, [period]);

  const handlePDFExport = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("ChronoTrack - Attendance Table", 14, 18);
    autoTable(doc, {
      startY: 26,
      head: [["Date", "Worked", "Remaining", "Overtime", "Status"]],
      body: attendanceRecords.map((rec) => [
        rec.date,
        rec.worked_hours,
        rec.remaining_hours,
        rec.overtime_hours,
        rec.status,
      ]),
    });
    doc.save("AttendanceTable.pdf");
  };

  const handleCSVExport = () => {
    if (attendanceRecords.length) {
      exportToCSV("attendance_week.csv", attendanceRecords);
    }
  };

  const handleLeaveFormClose = () => {
    setShowLeaveForm(false);
    fetchSummary();
  };

  const handleLeaveFormSuccess = () => {
    setShowLeaveForm(false);
    toast.success("Leave request submitted!");
    fetchSummary();
  };

  const renderView = () => {
    switch (view) {
      case "overview":
        return (
          <>
            {summary && <StatsCards summary={summary} />}
            <div className="relative flex items-center justify-center my-8">
              <div className="w-full h-[3px] bg-gradient-to-r from-sky-400 via-indigo-500 to-blue-600 rounded-full shadow-inner" />
              <span className="absolute bg-white px-4 text-sm text-gray-500 tracking-wide uppercase">
                Today’s Overview
              </span>
            </div>
            <div className="bg-white/90 p-6 rounded-2xl shadow-md border border-blue-100">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">Today’s Overview</h3>
              <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-1/2 flex justify-center">
                  <PunchControl summary={summary} setSummary={setSummary} />
                </div>
                <div className="w-full md:w-1/2">
                  <WorkTimeline />
                </div>
              </div>
            </div>
          </>
        );
      case "leave":
        return (
          <div className="flex flex-col gap-12 py-6 px-2 sm:px-4 lg:px-8 max-w-6xl mx-auto">
            <section className="bg-white rounded-3xl shadow-xl border border-blue-100 p-6 sm:p-8 space-y-6">
              {showLeaveForm ? (
                <LeaveRequestCard
                  onClose={handleLeaveFormClose}
                  onSuccess={handleLeaveFormSuccess}
                />
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                    <h2 className="text-2xl font-bold text-sky-800">Leave Overview</h2>
                    <button
                      onClick={() => setShowLeaveForm(true)}
                      className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white px-6 py-2 rounded-xl shadow-md transition font-semibold text-sm"
                    >
                      + Apply for Leave
                    </button>
                  </div>
                  <LeaveSummaryCard />
                </>
              )}
            </section>
            <div className="relative flex items-center justify-center">
              <div className="w-full h-[3px] bg-gradient-to-r from-sky-400 via-indigo-500 to-blue-600 rounded-full shadow-inner" />
              <span className="absolute bg-white px-4 text-sm text-gray-500 tracking-wide uppercase">
                Leave History
              </span>
            </div>
            <section className="bg-white rounded-3xl shadow-xl border border-blue-100 p-6 sm:p-8">
              <LeaveHistoryTable />
            </section>
          </div>
        );
      case "attendance":
        return (
          <div className="flex flex-col gap-12 py-6 px-2 sm:px-4 lg:px-8 max-w-6xl mx-auto">
            <section className="bg-white rounded-3xl shadow-xl border border-blue-100 p-6 sm:p-8 space-y-6">
              <h2 className="text-2xl font-bold text-sky-800">Weekly Work Overview</h2>
              <WorkChart />
            </section>
            <div className="relative flex items-center justify-center">
              <div className="w-full h-[3px] bg-gradient-to-r from-sky-400 via-indigo-500 to-blue-600 rounded-full shadow-inner" />
              <span className="absolute bg-white px-4 text-sm text-gray-500 tracking-wide uppercase">
                Attendance Table
              </span>
            </div>
            <section
              className="bg-white rounded-3xl shadow-xl border border-blue-100 p-6 sm:p-8 space-y-4"
              ref={dropdownRef}
            >
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
  <h2 className="text-xl font-semibold text-sky-800">Attendance Records</h2>
  <div className="flex flex-wrap gap-3 items-center">
    <label htmlFor="period" className="text-sm text-gray-700 font-medium">Period:</label>
    <select
      id="period"
      value={period}
      onChange={(e) => setPeriod(e.target.value)}
      className="border border-gray-300 rounded-lg px-3 py-1 text-sm shadow-sm"
    >
      <option value="today">Today</option>
      <option value="week">This Week</option>
      <option value="month">This Month</option>
    </select>
    <button
      onClick={handleCSVExport}
      className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
    >
      <FaFileCsv size={14} /> Export CSV
    </button>
    <button
      onClick={handlePDFExport}
      className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
    >
      <FaFilePdf size={14} /> Export PDF
    </button>
  </div>
</div>
              <AttendanceTable
                records={attendanceRecords}
                period={period}
                onPeriodChange={setPeriod}
              />
            </section>
          </div>
        );
      default:
        return <p className="text-red-500">Unknown view selected.</p>;
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50">
      {/* Sidebar */}
      <aside className="w-64 h-screen sticky top-0 bg-white/90 backdrop-blur border-r border-blue-100 shadow-md p-6 space-y-6 rounded-r-3xl flex flex-col">
        <div>
          <h2 className="text-2xl font-bold text-sky-700">My Dashboard</h2>
          <p className="text-sm text-gray-600 break-all">Logged in as: {email}</p>
        </div>

        <div className="space-y-2">
          {["overview", "leave", "attendance"].map((key) => (
            <button
              key={key}
              onClick={() => goToView(key)}
              className={`w-full text-left px-4 py-2 rounded-xl transition font-medium text-sm tracking-wide capitalize ${
                view === key
                  ? "bg-sky-600 text-white shadow"
                  : "bg-sky-50 text-sky-800 hover:bg-sky-100"
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        {/* Profile Dropdown */}
        <div className="border-t border-blue-100 pt-4">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-full flex items-center justify-between px-4 py-2 rounded-xl text-sky-800 hover:bg-sky-100 text-sm font-medium transition"
          >
            Profile
            {profileOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pl-4 mt-2 space-y-2">
                  <p className="text-sm text-gray-500 break-words">{email}</p>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="w-full px-4 py-2 text-left text-sm text-white bg-gradient-to-r from-indigo-500 to-sky-600 hover:from-indigo-600 hover:to-sky-700 rounded-lg shadow-sm transition"
                  >
                    Change Password
                  </button>
                  <LogoutButton />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 space-y-6 overflow-y-auto relative">
        {/* Back Button */}
        {viewHistory.length > 0 && (
          <div className="flex justify-start">
            <button
              onClick={() => {
                const lastView = viewHistory[viewHistory.length - 1];
                setViewHistory((prev) => prev.slice(0, -1));
                setView(lastView);
                localStorage.setItem("employeeView", lastView);
              }}
              className="mb-2 px-4 py-2 bg-white text-sky-700 border border-sky-200 rounded-xl shadow-sm hover:bg-sky-100 transition-all text-sm font-medium"
            >
              ← Back
            </button>
          </div>
        )}

        <h1 className="text-3xl font-bold text-sky-800 capitalize tracking-tight">
          {view} View
        </h1>

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Modals */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        email={email}
      />
    </div>
  );
}
