import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function EmployeePreviewCard({ limit = 5 }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/hr/employees", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error("Failed to fetch employees");

        const data = await res.json();
        setEmployees(data.slice(0, limit));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [limit]);

  const handleClick = (email) => {
    navigate(`/hr/employees/${encodeURIComponent(email)}`);
  };

  return (
    <div className="bg-transparent px-2 space-y-4 min-h-[280px]">
      <h3 className="text-lg font-semibold text-gray-800">Employees</h3>

      {loading ? (
        <div className="space-y-2">
          {[...Array(limit)].map((_, i) => (
            <div
              key={i}
              className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"
            ></div>
          ))}
        </div>
      ) : error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : (
        <ul className="divide-y text-sm bg-white rounded-xl">
          {employees.map((emp) => (
            <li
              key={emp.id || emp.email}
              onClick={() => handleClick(emp.email)}
              className="py-3 px-4 cursor-pointer hover:bg-blue-50 transition flex items-center"
            >
              <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold mr-3">
                {emp.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-gray-800">{emp.name}</p>
                <p className="text-gray-500 text-xs">{emp.email}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        className="mt-4 text-sm font-medium text-blue-600 hover:underline"
        onClick={() => navigate("/hr/employees")}
      >
        Show All Employees →
      </button>
    </div>
  );
}
