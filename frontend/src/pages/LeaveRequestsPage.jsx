import { useEffect, useState } from "react";
import axios from "axios";
import { format } from "date-fns";
import toast from "react-hot-toast";

export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/hr/leave-requests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRequests(res.data);
    } catch {
      setError("❌ Failed to fetch leave requests.");
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (id, action) => {
    const endpoint =
      action === "approve"
        ? `/hr/leave-requests/${id}/approve`
        : `/hr/leave-requests/${id}/deny`;

    try {
      const token = localStorage.getItem("token");
      await axios.post(`http://localhost:5000${endpoint}`, null, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success(`Request ${action}d successfully`);
      setRequests((prev) => prev.filter((req) => req.id !== id));
    } catch {
      toast.error(`Failed to ${action} request`);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="bg-white rounded-2xl shadow p-6">
        <h2 className="text-2xl font-bold text-blue-700 mb-4">
          All Pending Leave Requests
        </h2>

        {loading ? (
          <p className="text-gray-500 text-sm">Loading leave requests...</p>
        ) : error ? (
          <p className="text-red-600 text-sm">{error}</p>
        ) : requests.length === 0 ? (
          <p className="text-gray-500 text-sm">No pending leave requests.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border border-gray-200">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="px-4 py-2 border">Employee</th>
                  <th className="px-4 py-2 border">Start Date</th>
                  <th className="px-4 py-2 border">End Date</th>
                  <th className="px-4 py-2 border">Reason</th>
                  <th className="px-4 py-2 border">Submitted</th>
                  <th className="px-4 py-2 border text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 border font-medium text-blue-800">
                      {req.employee}
                    </td>
                    <td className="px-4 py-2 border">
                      {format(new Date(req.start_date), "MMM dd, yyyy")}
                    </td>
                    <td className="px-4 py-2 border">
                      {format(new Date(req.end_date), "MMM dd, yyyy")}
                    </td>
                    <td className="px-4 py-2 border text-gray-700 italic">
                      {req.reason}
                    </td>
                    <td className="px-4 py-2 border text-gray-500">
                      {format(new Date(req.submitted_at), "MMM dd, HH:mm")}
                    </td>
                    <td className="px-4 py-2 border text-center space-x-2">
                      <button
                        onClick={() => handleDecision(req.id, "approve")}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleDecision(req.id, "deny")}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs"
                      >
                        Deny
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
