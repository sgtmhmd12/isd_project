import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function LeaveHistoryTable() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);

  const fetchLeaveHistory = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/employee/leave-history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to load leave history");
      setLeaves(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveHistory();
  }, []);

  const filteredLeaves =
    filter === "all" ? leaves : leaves.filter((leave) => leave.status === filter);

  const toggleSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const ids = filteredLeaves.map((l) => l.id);
    const allSelected = ids.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : ids);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return toast.error("No requests selected");

    toast(
      (t) => (
        <span className="flex flex-col gap-2">
          <span>Delete {selectedIds.length} selected requests?</span>
          <div className="flex justify-end gap-4">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                const token = localStorage.getItem("token");
                const res = await fetch(
                  "http://localhost:5000/employee/leave-delete-bulk",
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${token}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ ids: selectedIds }),
                  }
                );
                const result = await res.json();
                if (!res.ok) {
                  toast.error(result.detail || "Bulk delete failed");
                  return;
                }
                toast.success(result.message || "Deleted");
                setLeaves((prev) =>
                  prev.filter((l) => !selectedIds.includes(l.id))
                );
                setSelectedIds([]);
              }}
              className="text-sm text-red-600 font-semibold"
            >
              Confirm
            </button>
          </div>
        </span>
      ),
      { duration: 8000 }
    );
  };

  const handleSingleDelete = (leave) => {
    toast(
      (t) => (
        <span className="flex flex-col gap-2">
          <span>Delete this leave request?</span>
          <div className="flex justify-end gap-4">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                const token = localStorage.getItem("token");
                const res = await fetch(
                  `http://localhost:5000/employee/leave-delete-bulk`,
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${token}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ ids: [leave.id] }),
                  }
                );
                const result = await res.json();
                if (!res.ok) {
                  toast.error(result.detail || "Delete failed");
                  return;
                }
                toast.success("Deleted");
                setLeaves((prev) => prev.filter((l) => l.id !== leave.id));
                setSelectedIds((prev) => prev.filter((id) => id !== leave.id));
              }}
              className="text-sm text-red-600 font-semibold"
            >
              Confirm
            </button>
          </div>
        </span>
      ),
      { duration: 8000 }
    );
  };

  const handleCancel = (leave) => {
    toast(
      (t) => (
        <span className="flex flex-col gap-2">
          <span>Cancel this leave request?</span>
          <div className="flex justify-end gap-4">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                const token = localStorage.getItem("token");
                const res = await fetch(
                  `http://localhost:5000/employee/leave-cancel/${leave.id}`,
                  {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                  }
                );
                if (!res.ok) {
                  toast.error("Cancel failed");
                } else {
                  toast.success("Cancelled");
                  fetchLeaveHistory();
                }
              }}
              className="text-sm text-orange-600 font-semibold"
            >
              Confirm
            </button>
          </div>
        </span>
      ),
      { duration: 8000 }
    );
  };

  if (loading)
    return <div className="p-4 bg-white rounded shadow">Loading...</div>;
  if (error)
    return (
      <div className="p-4 bg-white rounded shadow text-red-600">Error: {error}</div>
    );

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <h2 className="text-xl font-semibold text-sky-800 mb-4">Leave History</h2>

      <div className="flex justify-between items-center mb-6">
        <div>
          <label className="text-sm text-gray-700 mr-2">Filter:</label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border px-2 py-1 rounded text-sm"
          >
            <option value="all">All</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="denied">Denied</option>
          </select>
        </div>

        <button
          onClick={handleBulkDelete}
          disabled={selectedIds.length === 0}
          className={`px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded ${
            selectedIds.length === 0 ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          Delete Selected
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLeaves.map((leave) => (
          <div
            key={leave.id}
            className="relative border rounded-lg p-4 shadow hover:shadow-md transition bg-white"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(leave.id)}
                onChange={() => toggleSelection(leave.id)}
                className="mt-1"
              />

              <div className="flex-grow text-sm text-gray-700 space-y-1">
                <div>
                  <strong>Start:</strong>{" "}
                  {new Date(leave.start_date).toLocaleDateString()}
                </div>
                <div>
                  <strong>End:</strong>{" "}
                  {new Date(leave.end_date).toLocaleDateString()}
                </div>
                <div>
                  <strong>Reason:</strong> {leave.reason || "—"}
                </div>
                <div>
                  <strong>Submitted:</strong>{" "}
                  {new Date(leave.submitted_at).toLocaleDateString()}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span
                className={`text-xs font-semibold px-2 py-1 rounded-full ${
                  leave.status === "approved"
                    ? "bg-green-100 text-green-700"
                    : leave.status === "pending"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
              </span>

              <div className="space-x-3 text-sm">
                {leave.status === "pending" && (
                  <button
                    onClick={() => handleCancel(leave)}
                    className="text-orange-600 hover:underline"
                  >
                    Cancel
                  </button>
                )}
                <button
                  onClick={() => handleSingleDelete(leave)}
                  className="text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
