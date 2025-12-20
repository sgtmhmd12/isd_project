import { useEffect, useState } from "react";

export default function StatCardsHR() {
  const [stats, setStats] = useState({
    total_employees: 0,
    total_hours: 0,
    on_time_percentage: 0,
    late_count: 0,
    absent_count: 0,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/hr/summary-stats", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to fetch stats");
        setStats(data);
      } catch (err) {
        setError(err.message);
      }
    };

    fetchStats();
  }, []);

  if (error) {
    return <p className="text-red-600 text-sm">{error}</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white p-5 rounded-xl shadow border-l-4 border-blue-500">
        <h3 className="text-gray-500 text-sm">Total Employees</h3>
        <p className="text-2xl font-bold text-blue-700">{stats.total_employees}</p>
      </div>
      <div className="bg-white p-5 rounded-xl shadow border-l-4 border-indigo-500">
        <h3 className="text-gray-500 text-sm">Total Hours Logged</h3>
        <p className="text-2xl font-bold text-indigo-700">{stats.total_hours.toFixed(1)}</p>
      </div>
      <div className="bg-white p-5 rounded-xl shadow border-l-4 border-green-500">
        <h3 className="text-gray-500 text-sm">On-Time %</h3>
        <p className="text-2xl font-bold text-green-700">{stats.on_time_percentage.toFixed(1)}%</p>
      </div>
      <div className="bg-white p-5 rounded-xl shadow border-l-4 border-red-500">
        <h3 className="text-gray-500 text-sm">Late / Absent</h3>
        <p className="text-2xl font-bold text-red-700">
          {stats.late_count} / {stats.absent_count}
        </p>
      </div>
    </div>
  );
}
