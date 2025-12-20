import { useEffect, useState } from "react";
import { exportToCSV } from "../utils/csvExport";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";

export default function AllAttendanceTable({
  limit,
  hideExport = false,
  hideSearch = false,
  onSelectEmail,
}) {
  const [records, setRecords] = useState([]);
  const [period, setPeriod] = useState("week");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setLoading(true);
    fetch(`http://localhost:5000/hr/all-attendance?period=${period}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setRecords)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [period]);

  const filtered = records
    .filter(
      (rec) =>
        rec.name.toLowerCase().includes(search.toLowerCase()) ||
        rec.email.toLowerCase().includes(search.toLowerCase())
    )
    .slice(0, limit || records.length);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("All Employee Attendance", 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [["Name", "Email", "Date", "Worked", "Remaining", "Overtime", "Status"]],
      body: filtered.map((r) => [
        r.name,
        r.email,
        r.date,
        r.worked_hours,
        r.remaining_hours,
        r.overtime_hours,
        r.status,
      ]),
    });
    doc.save("AllAttendance.pdf");
  };

  const exportCSV = () => {
    exportToCSV("AllAttendance.csv", filtered);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 space-y-4">
      <div className="flex flex-col lg:flex-row justify-between gap-4 lg:items-center">
        <div className="flex items-center gap-2">
          <label htmlFor="period" className="text-sm font-medium text-gray-700">Period:</label>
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
        </div>

        {!hideSearch && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1 text-sm shadow-sm w-64"
            />
            {!hideExport && (
              <div className="flex gap-2">
                <button
                  onClick={exportCSV}
                  className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
                >
                  <FaFileCsv size={14} />Export CSV
                </button>
                <button
                  onClick={exportPDF}
                  className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
                >
                  <FaFilePdf size={14} />Export PDF
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading attendance records...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-500">No records found for this period.</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Showing <span className="font-medium">{filtered.length}</span> record{filtered.length > 1 ? "s" : ""}
          </p>
          <div className="overflow-auto max-h-[600px] rounded-xl border border-gray-200">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-blue-50 text-blue-800 font-semibold">
                <tr>
                  <th className="px-4 py-2 border">Name</th>
                  <th className="px-4 py-2 border">Email</th>
                  <th className="px-4 py-2 border">Date</th>
                  <th className="px-4 py-2 border text-right">Worked</th>
                  <th className="px-4 py-2 border text-right">Remaining</th>
                  <th className="px-4 py-2 border text-right">Overtime</th>
                  <th className="px-4 py-2 border text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rec, idx) => (
                  <tr
                    key={idx}
                    onClick={() => onSelectEmail?.(rec.email)}
                    className="hover:bg-sky-50 cursor-pointer transition"
                    title="Click to view full summary"
                  >
                    <td className="px-4 py-2 border font-medium text-gray-800">{rec.name}</td>
                    <td className="px-4 py-2 border text-gray-600">{rec.email}</td>
                    <td className="px-4 py-2 border">{rec.date}</td>
                    <td className="px-4 py-2 border text-right">{rec.worked_hours}</td>
                    <td className="px-4 py-2 border text-right">{rec.remaining_hours}</td>
                    <td className="px-4 py-2 border text-right text-green-700">{rec.overtime_hours}</td>
                    <td className="px-4 py-2 border text-center">
                      <span
                        className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide ${
                          rec.status === "On Time"
                            ? "bg-green-100 text-green-700"
                            : rec.status === "Late"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
