import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = {
  "On Time": "#22c55e",   // green
  "Late": "#f59e0b",      // yellow
  "Absent": "#ef4444",    // red
};

export default function AttendanceChartCard() {
  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDistribution = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/hr/attendance-distribution", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error("Failed to fetch attendance distribution");

        const result = await res.json();
        const formatted = Object.entries(result).map(([key, value]) => ({
          name: formatLabel(key),
          value,
        }));

        setData(formatted);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDistribution();
  }, []);

  const formatLabel = (status) => {
    if (status === "on_time") return "On Time";
    if (status === "late") return "Late";
    if (status === "absent") return "Absent";
    return status;
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">Today's Attendance Status</h3>

      {loading ? (
        <p className="text-gray-500 text-sm">Loading chart...</p>
      ) : error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              label
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[entry.name] || "#8884d8"} />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
