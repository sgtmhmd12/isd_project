import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#10b981", "#f59e0b", "#ef4444"];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    const entry = payload[0];
    return (
      <div className="bg-white border border-gray-200 rounded p-2 shadow text-sm">
        <p className="text-gray-800 font-medium">
          {entry.name}: {entry.value} ({((entry.percent || 0) * 100).toFixed(0)}%)
        </p>
      </div>
    );
  }
  return null;
};

export default function AttendanceDistributionChartCard() {
  const [distribution, setDistribution] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDistribution = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/hr/attendance-distribution", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error("Failed to fetch attendance distribution");

        const data = await res.json();
        setDistribution([
          { name: "On Time", value: data.on_time },
          { name: "Late", value: data.late },
          { name: "Absent", value: data.absent },
        ]);
      } catch (err) {
        console.error("Fetch error:", err);
        setDistribution(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDistribution();
  }, []);

  const total = distribution?.reduce((sum, d) => sum + d.value, 0) || 0;

  if (loading) return <p className="text-sm text-gray-500">Loading chart...</p>;
  if (!distribution || total === 0)
    return <p className="text-sm text-gray-500">No attendance data for today.</p>;

  return (
    <div className="bg-white p-6 rounded-2xl shadow-md min-h-[360px] flex flex-col">
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={distribution}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={100}
            innerRadius={70}
            paddingAngle={2}
            cornerRadius={8}
            label={({ name, percent }) =>
              `${name} (${(percent * 100).toFixed(0)}%)`
            }
          >
            {distribution.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            formatter={(value, entry, index) => (
              <span style={{ color: COLORS[index] }} className="text-sm font-medium">
                {value}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
