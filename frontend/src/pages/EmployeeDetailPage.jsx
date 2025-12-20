// src/pages/EmployeeDetailPage.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import AttendanceSummaryCard from "../components/AttendanceSummaryCard";
import PayrollSummaryCard from "../components/PayrollSummaryCard";

export default function EmployeeDetailPage() {
  const { email } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || "/hr/employees";

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("today");

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(
          `http://localhost:5000/hr/employees/${encodeURIComponent(email)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (!res.ok) throw new Error("Failed to load employee info");
        const data = await res.json();
        setEmployee(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployee();
  }, [email]);

  const renderHeader = () => (
    <div className="flex items-center justify-between flex-wrap gap-2">
      <button
        onClick={() => navigate(from)}
        className="px-4 py-2 bg-white text-blue-700 border border-blue-200 rounded-xl shadow-sm hover:bg-blue-50 transition-all text-sm font-medium"
      >
        ← Back
      </button>

      <div className="flex gap-2">
        {["today", "week", "month"].map((key) => {
          const label =
            key === "today" ? "Today" : key === "week" ? "This Week" : "This Month";
          return (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              className={`px-4 py-1.5 text-sm font-medium rounded-full transition-all duration-150 border focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-300 ${
                period === key
                  ? "bg-blue-600 text-white border-blue-600 shadow"
                  : "bg-white text-blue-600 border-blue-300 hover:bg-blue-50"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderProfile = () => (
    <section className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
      <h1 className="text-2xl font-bold text-blue-700 mb-4">Employee Profile</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-700">
        <div className="space-y-1">
          <p>
            <span className="font-semibold">Name:</span> {employee.name || "N/A"}
          </p>
          <p>
            <span className="font-semibold">Email:</span> {employee.email}
          </p>
          <p>
            <span className="font-semibold">Role:</span> {employee.role}
          </p>
        </div>
      </div>
    </section>
  );

  const renderCards = () => (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <section className="bg-white p-6 rounded-xl shadow border border-gray-100 xl:col-span-2">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">
          Attendance – {period === "today" ? "Today" : period === "week" ? "This Week" : "This Month"}
        </h2>
        <AttendanceSummaryCard email={email} period={period} />
      </section>

      <section className="bg-white p-6 rounded-xl shadow border border-gray-100 xl:col-span-1">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Payroll Summary</h2>
        <PayrollSummaryCard email={email} />
      </section>
    </div>
  );

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      {renderHeader()}

      {loading ? (
        <div className="flex items-center gap-2 text-gray-500 text-sm">
          <span className="animate-spin h-4 w-4 border-2 border-t-transparent border-blue-500 rounded-full"></span>
          Loading employee data...
        </div>
      ) : error ? (
        <p className="text-red-500 text-sm">{error}</p>
      ) : (
        <>
          {renderProfile()}
          {renderCards()}
        </>
      )}
    </div>
  );
}
