import { useEffect, useState } from "react";
import { CircularProgressbarWithChildren, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import toast from "react-hot-toast";

export default function PunchControl({ summary, setSummary }) {
  const [worked, setWorked] = useState(0);
  const [remaining, setRemaining] = useState(8);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const fetchSummary = async () => {
    try {
      const res = await fetch("http://localhost:5000/employee/today-summary", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch summary");
      const data = await res.json();
      setSummary(data);

      const [wh, wm] = data.worked_hours.split(":").map(Number);
      const [rh, rm] = data.remaining_hours.split(":").map(Number);
      setWorked(+(wh + wm / 60).toFixed(2));
      setRemaining(+(rh + rm / 60).toFixed(2));
    } catch (err) {
      console.error("Failed to fetch punch data:", err);
      toast.error("Could not refresh attendance data");
    }
  };

  const handlePunch = async () => {
    if (!summary) return;
    const currentlyPunchedIn = summary.sessions?.some((s) => !s.punch_out);
    const action = currentlyPunchedIn ? "punch-out" : "punch-in";

    try {
      setLoading(true);

      const res = await fetch(`http://localhost:5000/employee/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Punch failed");

      toast.success(data.message || `${action === "punch-in" ? "Punched in" : "Punched out"} successfully`);
      await fetchSummary(); // Refresh state
    } catch (err) {
      console.error("Punch error:", err.message);
      toast.error(err.message || "Punch failed");
    } finally {
      setLoading(false);
    }
  };

  const total = worked + remaining || 1;
  const percentRemaining = (remaining / total) * 100;
  const currentlyPunchedIn = summary?.sessions?.some((s) => !s.punch_out);

  return (
    <div className="flex flex-col md:flex-row items-start gap-6">
      <div className="flex flex-col items-center w-full md:w-64">
        <h3 className="text-gray-600 text-sm mb-2">Today’s Attendance</h3>

        <div className="w-40 h-40 mb-3">
          <CircularProgressbarWithChildren
            value={percentRemaining}
            styles={buildStyles({
              pathColor: "#22c55e",
              trailColor: "#e5e7eb",
            })}
          >
            <div className="text-center text-sm text-gray-600">
              <p>Worked</p>
              <p className="text-lg font-bold text-gray-900">{summary?.worked_hours || "00:00"}</p>
            </div>
          </CircularProgressbarWithChildren>
        </div>

        <div className="bg-black text-white text-xs px-4 py-1 rounded mb-2 font-semibold">
          Production: {worked} hrs
        </div>

        {summary?.sessions?.length > 0 && (
          <p className="text-sm text-gray-700 mb-2">
            First In: {summary.sessions[0].punch_in}
          </p>
        )}

        <button
          onClick={handlePunch}
          disabled={loading}
          className={`bg-gradient-to-r ${
            currentlyPunchedIn
              ? "from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700"
              : "from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          } text-white font-semibold px-6 py-2 rounded-md shadow-md w-full mt-2 transition`}
        >
          {loading ? "Processing..." : currentlyPunchedIn ? "Punch Out" : "Punch In"}
        </button>
      </div>

      {/* Session List */}
      <div className="flex-1 w-full mt-4 md:mt-0">
        <h4 className="text-sm text-gray-600 font-semibold mb-2">Today's Sessions</h4>
        <div className="space-y-2">
          {summary?.sessions?.length ? (
            summary.sessions.map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-4 p-3 bg-white rounded-xl border border-blue-100 shadow-sm"
              >
                <span className="text-sm font-medium text-gray-800">#{i + 1}</span>
                <div className="flex-1 text-sm text-gray-600">
                  In: <span className="font-semibold">{s.punch_in}</span> — Out:{" "}
                  <span className="font-semibold">
                    {s.punch_out || " Working"}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm italic text-gray-400">No sessions yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
