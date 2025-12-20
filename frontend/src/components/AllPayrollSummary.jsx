import { useEffect, useState } from "react";
import axios from "axios";
import { exportToCSV } from "../utils/csvExport";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FileText } from "lucide-react";
import { motion } from "framer-motion";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";
export default function AllPayrollSummary({ onSelectEmail }) {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      console.error("No token found in localStorage.");
      return;
    }

    setLoading(true);
    axios
      .get("/hr/payroll-summary-all", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setRecords(res.data))
      .catch((err) => {
        console.error("Failed to fetch payroll summary all:", err);
        setRecords([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = records.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.email.toLowerCase().includes(search.toLowerCase())
  );

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Payroll Summary - All Employees", 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [["Name", "Email", "Base", "Worked", "Remaining", "Overtime", "Bonus", "Deduction", "Final"]],
      body: filtered.map((r) => [
        r.name,
        r.email,
        `$${r.base_salary}`,
        r.total_worked_hours,
        r.total_remaining_hours,
        r.total_overtime_hours,
        `$${r.bonus}`,
        `$${r.deduction}`,
        `$${r.final_salary}`,
      ]),
    });
    doc.save("PayrollSummary.pdf");
  };

  const exportCSV = () => {
    exportToCSV("PayrollSummary.csv", filtered);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4"
    >
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2 text-sky-800">
          <FileText className="w-5 h-5 text-sky-500" />
          Payroll Summary ({filtered.length})
        </h2>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1 text-sm w-full md:w-72"
        />
      </div>

      <div className="flex justify-end gap-2">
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
         <FaFilePdf size={14} /> Export PDF
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading payroll summary...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-500">No payroll records found.</p>
      ) : (
        <div className="overflow-auto rounded border border-gray-200 max-h-[600px]">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gradient-to-r from-blue-100 to-sky-100 text-blue-800 font-semibold">
              <tr>
                <th className="px-4 py-2 border">Name</th>
                <th className="px-4 py-2 border">Email</th>
                <th className="px-4 py-2 border text-right">Base</th>
                <th className="px-4 py-2 border text-right">Worked</th>
                <th className="px-4 py-2 border text-right">Remaining</th>
                <th className="px-4 py-2 border text-right">Overtime</th>
                <th className="px-4 py-2 border text-right">Bonus</th>
                <th className="px-4 py-2 border text-right">Deduction</th>
                <th className="px-4 py-2 border text-right">Final</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rec, idx) => (
                <tr
                  key={idx}
                  onClick={() => onSelectEmail?.(rec.email)}
                  className="even:bg-gray-50 hover:bg-sky-50 cursor-pointer transition"
                  title="Click to view details"
                >
                  <td className="px-4 py-2 border font-medium text-gray-800">{rec.name}</td>
                  <td className="px-4 py-2 border text-gray-600">{rec.email}</td>
                  <td className="px-4 py-2 border text-right">${rec.base_salary}</td>
                  <td className="px-4 py-2 border text-right">{rec.total_worked_hours}</td>
                  <td className="px-4 py-2 border text-right">{rec.total_remaining_hours}</td>
                  <td className="px-4 py-2 border text-right text-green-700">{rec.total_overtime_hours}</td>
                  <td className="px-4 py-2 border text-right text-green-600">${rec.bonus}</td>
                  <td className="px-4 py-2 border text-right text-red-600">${rec.deduction}</td>
                  <td className="px-4 py-2 border text-right font-semibold text-blue-900">
                    ${rec.final_salary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
