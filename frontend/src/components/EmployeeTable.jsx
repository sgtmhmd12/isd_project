import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exportToCSV } from "../utils/csvExport";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FaFileCsv, FaFilePdf } from "react-icons/fa";
import toast from "react-hot-toast";

export default function EmployeeTable({ onSelect }) {
  const [employees, setEmployees] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState("");

  const navigate = useNavigate();

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/hr/employees", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to load employees");

      const data = await res.json();
      const nonHrEmployees = data.filter((emp) => emp.role !== "hr");
      setEmployees(nonHrEmployees);
      setFiltered(nonHrEmployees);
    } catch (err) {
      toast.error(err.message || "Failed to fetch employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    const term = search.toLowerCase();
    const filteredData = employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(term) ||
        emp.email.toLowerCase().includes(term)
    );
    setFiltered(filteredData);
  }, [search, employees]);

  const handleSelect = (email) => {
    setSelectedEmail(email);
    if (onSelect) onSelect(email); // tell parent to switch to detail view
  };

  const exportCSV = () => {
    const csvData = filtered.map(({ name, email, role }) => ({ name, email, role }));
    exportToCSV("employees.csv", csvData);
    toast.success("CSV exported");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Employee List", 14, 16);
    autoTable(doc, {
      startY: 24,
      head: [["Name", "Email", "Role"]],
      body: filtered.map((emp) => [emp.name, emp.email, emp.role]),
    });
    doc.save("employees.pdf");
    toast.success("PDF exported");
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-gray-100 p-6 rounded-2xl shadow space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h2 className="text-xl font-bold text-sky-800">Employees</h2>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 text-sm w-full md:w-64 shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
          aria-label="Search employees"
        />
        <div className="flex gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
          >
            <FaFileCsv size={14} /> Export CSV
          </button>
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white text-sm px-4 py-2 rounded-xl shadow transition"
          >
            <FaFilePdf size={14} /> Export PDF
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500 text-sm">Loading employees...</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-500 text-sm">No employees found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full text-sm text-left bg-white">
            <thead className="bg-sky-50 text-sky-800 font-semibold">
              <tr>
                <th className="px-4 py-2 border">Name</th>
                <th className="px-4 py-2 border">Email</th>
                <th className="px-4 py-2 border">Role</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp, idx) => (
                <tr
                  key={idx}
                  onClick={() => handleSelect(emp.email)}
                  onKeyDown={(e) => e.key === "Enter" && handleSelect(emp.email)}
                  tabIndex={0}
                  role="button"
                  className={`hover:bg-sky-50 focus:outline-none focus:ring focus:ring-sky-200 cursor-pointer transition ${
                    selectedEmail === emp.email ? "bg-sky-100" : ""
                  }`}
                  title={`Click to view details for ${emp.name}`}
                >
                  <td className="px-4 py-2 border font-medium text-gray-800">
                    {emp.name}
                  </td>
                  <td className="px-4 py-2 border text-gray-600">{emp.email}</td>
                  <td className="px-4 py-2 border capitalize text-gray-700">
                    {emp.role}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}