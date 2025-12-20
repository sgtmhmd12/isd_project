// src/pages/ChangeExpiredPasswordPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function ChangeExpiredPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [token, setToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const t = localStorage.getItem("resetToken");
    if (!t) {
      toast.error("Missing reset token");
      navigate("/login");
    } else {
      setToken(t);
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("http://localhost:5000/employee/expired-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to update password");

      toast.success("Password changed successfully");
      localStorage.removeItem("resetToken");
      navigate("/login");
    } catch (err) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white shadow-xl rounded-xl border border-blue-100">
      <h2 className="text-2xl font-bold text-sky-700 mb-4">Set New Password</h2>
      <p className="text-sm text-gray-500 mb-6">
        Your temporary password has expired. Please set a new one.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>
        <div>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>
        <div className="text-sm text-right text-blue-600 cursor-pointer hover:underline" onClick={() => setShowPassword(!showPassword)}>
          {showPassword ? "Hide Passwords" : "Show Passwords"}
        </div>
        <button
          type="submit"
          className="w-full bg-sky-600 hover:bg-sky-700 text-white py-2 rounded shadow"
          disabled={submitting}
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
