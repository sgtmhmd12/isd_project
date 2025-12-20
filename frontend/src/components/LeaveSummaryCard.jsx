import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function LeaveSummaryCard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch("http://localhost:5000/employee/leave-summary", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to load leave summary");

        setSummary(data);
      } catch (err) {
        toast.error(err.message || "Could not fetch leave summary");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading) return <div className="p-6 bg-white rounded-xl shadow">Loading leave summary...</div>;
  if (!summary) return null;

  const cards = [
    { label: "Total Leaves", value: summary.total, color: "bg-blue-100", text: "text-blue-800" },
    { label: "Taken", value: summary.taken, color: "bg-green-100", text: "text-green-800" },
    { label: "Requests", value: summary.request, color: "bg-yellow-100", text: "text-yellow-800" },
    { label: "Absent", value: summary.absent, color: "bg-red-100", text: "text-red-800" },
    { label: "Worked Days", value: summary.workedDays, color: "bg-indigo-100", text: "text-indigo-800" },
    { label: "Loss of Pay", value: summary.lossOfPay, color: "bg-rose-100", text: "text-rose-800" },
  ];

  return (
    <div className="bg-white/80 backdrop-blur-lg p-6 rounded-2xl shadow-xl border border-gray-100">
      
  
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
        {cards.map(({ label, value, color, text }) => (
          <div
            key={label}
            className={`rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-300 transform hover:scale-105 ${color} ${text} bg-gradient-to-br from-white to-gray-50 border border-gray-200`}
          >
            <div className="flex flex-col items-center justify-center text-center space-y-1">
              <span className="text-3xl font-extrabold tracking-tight">{value}</span>
              <span className="text-sm font-medium text-gray-600">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
