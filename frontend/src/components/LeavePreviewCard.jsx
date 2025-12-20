import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LeavePreviewCard({ limit = 5 }) {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLeaves = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/hr/leave-requests", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("Failed to fetch leave requests");
        const data = await res.json();
        setLeaves(data.slice(0, limit));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaves();
  }, [limit]);

  return (
    <div className="bg-transparent px-2 space-y-4 min-h-[280px]">
      <h3 className="text-lg font-semibold text-gray-800">Leave Requests</h3>

      {loading ? (
        <div className="space-y-2">
          {[...Array(limit)].map((_, i) => (
            <div key={i} className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : leaves.length === 0 ? (
        <p className="text-gray-500 text-sm">No pending leave requests.</p>
      ) : (
        <ul className="divide-y bg-white rounded-xl text-sm">
          {leaves.map((req) => (
            <li key={req.id} className="flex items-start px-4 py-3 gap-3 hover:bg-blue-50 transition">
              <div className="w-9 h-9 bg-yellow-100 text-yellow-700 rounded-full flex items-center justify-center font-bold text-xs">
                {req.employee
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-800">{req.employee}</p>
                <p className="text-gray-600 text-xs">
                  {req.start_date} → {req.end_date}
                </p>
                <p className="text-gray-500 text-xs italic">{req.reason}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        className="mt-4 text-sm font-medium text-blue-600 hover:underline"
        onClick={() => navigate("/hr/leave-requests")}
      >
        Show All Leave Requests →
      </button>
    </div>
  );
}
