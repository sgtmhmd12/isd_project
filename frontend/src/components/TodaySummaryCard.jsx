import { useEffect, useState } from "react";

export default function TodaySummaryCard() {
  const [summary , setSummary] = useState(null);
  const [error , setError] = useState(null);
  const [loading , setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      const token = localStorage.getItem("token");

      try{
        const res = await fetch("http://localhost:5000/employee/today-summary",{
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        if(!res.ok) throw new Error(data.detail || "Failed to load Summary");
        setSummary(data);

      }
      catch(err){
        setError(err.message);
      }
      finally{
        setLoading(false);
      }
    };
    fetchSummary();
},[]);

if (loading) return <div className="p-4 bg-white rounded shadow">Loading summary...</div>;
  if (error) return <div className="p-4 bg-white rounded shadow text-red-600">Error: {error}</div>;
  if (!summary) return null;

  const statusColor = {
    "On Time": "bg-green-100 text-green-800",
    "Late": "bg-yellow-100 text-yellow-800",
    "Absent": "bg-red-100 text-red-800",
  };

  return (
    <div className="bg-white p-6 rounded shadow-md">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Today’s Attendance</h2>

      <div className="flex flex-wrap gap-4 mb-4">
        <div>
          <span className="font-medium text-gray-600">Date:</span> {summary.date}
        </div>
        <div>
          <span className="font-medium text-gray-600">Status:</span>{" "}
          <span className={`px-2 py-1 rounded text-sm ${statusColor[summary.status]}`}>
            {summary.status}
          </span>
        </div>
        <div>
          <span className="font-medium text-gray-600">Worked Hours:</span> {summary.worked_hours}
        </div>
        <div>
          <span className="font-medium text-gray-600">Remaining Hours:</span> {summary.remaining_hours}
        </div>
        <div>
          <span className="font-medium text-gray-600">Overtime:</span> {summary.overtime_hours}
        </div>
      </div>

      {summary.sessions?.length > 0 && (
        <div>
          <h3 className="text-md font-semibold text-gray-700 mb-2">Punch Sessions</h3>
          <ul className="list-disc list-inside text-sm text-gray-700">
            {summary.sessions.map((s, i) => (
              <li key={i}>
                In: {s.punch_in} — Out: {s.punch_out || "Still working..."}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}