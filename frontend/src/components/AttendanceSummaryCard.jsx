import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { exportToCSV } from "../utils/csvExport";
import AttendanceChart from "./AttendanceChart";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";

export default function AttendanceSummaryCard({ email, period: externalPeriod }) {
  const [summary, setSummary] = useState([]);
  const [internalPeriod, setInternalPeriod] = useState("week");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const period = externalPeriod || internalPeriod;

  const fetchSummary = async () => {
    if (!email) return;
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:5000/hr/attendance-summary/${email}?period=${period}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to load summary");
      }

      const data = await res.json();
      setSummary(data.summary || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePDFExport = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Attendance Summary - ${email}`, 14, 18);

    autoTable(doc, {
      startY: 26,
      head: [["Date", "Worked", "Remaining", "Overtime", "Status"]],
      body: summary.map((item) => [
        item.date,
        item.worked_hours,
        item.remaining_hours,
        item.overtime_hours,
        item.status,
      ]),
    });

    doc.save(`attendance_summary_${period}.pdf`);
  };

  const handleCSVExport = () => {
    exportToCSV(`attendance_summary_${period}.csv`, summary);
  };

  useEffect(() => {
    fetchSummary();
  }, [email, period]);

  return (
    <div className="bg-white/70 backdrop-blur-lg border border-blue-100 rounded-2xl p-8 shadow-md space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-sky-800"> Attendance Summary</h2>
          {email && <p className="text-sm text-gray-500 mt-1">for <span className="font-semibold">{email}</span></p>}
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          {!externalPeriod && (
            <div className="flex flex-col text-sm text-gray-600">
              <label htmlFor="period" className="mb-1 font-medium">Select Period:</label>
              <select
                id="period"
                value={internalPeriod}
                onChange={(e) => setInternalPeriod(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1 text-sm shadow-sm"
              >
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>
          )}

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

      {loading ? (
        <p className="text-gray-500 text-sm">Loading attendance data...</p>
      ) : error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : summary.length === 0 ? (
        <p className="text-gray-500 text-sm">No attendance data available.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full text-sm text-left bg-white rounded-xl">
              <thead className="bg-blue-50 text-gray-700 font-semibold tracking-wide text-sm">
                <tr>
                  <th className="px-4 py-2 border">Date</th>
                  <th className="px-4 py-2 border">Worked</th>
                  <th className="px-4 py-2 border">Remaining</th>
                  <th className="px-4 py-2 border">Overtime</th>
                  <th className="px-4 py-2 border">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-2 border">{item.date}</td>
                    <td className="px-4 py-2 border">{item.worked_hours}</td>
                    <td className="px-4 py-2 border">{item.remaining_hours}</td>
                    <td className="px-4 py-2 border">{item.overtime_hours}</td>
                    <td className="px-4 py-2 border">
                      <span
                        className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide ${
                          item.status === "On Time"
                            ? "bg-green-100 text-green-700"
                            : item.status === "Late"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AttendanceChart data={summary} />
        </>
      )}
    </div>
  );
}
