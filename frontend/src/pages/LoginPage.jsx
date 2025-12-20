import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import toast from "react-hot-toast";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [expiredTokenDetected, setExpiredTokenDetected] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
const res = await fetch("http://localhost:5000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 403) {
        const resetToken = res.headers.get("X-Reset-Token");
        if (!resetToken) {
          toast.error("Server did not return reset token. Contact admin.");
          return;
        }
        localStorage.setItem("resetToken", resetToken);
        setExpiredTokenDetected(true);
        toast.error("Your password has expired. Click Reset Password below.");
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Login failed");

      localStorage.setItem("token", data.access_token);
      const decoded = jwtDecode(data.access_token);
      const role = String(decoded?.role || "").trim().toLowerCase();
      localStorage.setItem("role", role);

      if (!role) {
        toast.error("User role missing in token. Contact admin.");
        return;
      }

      toast.success("Welcome back!");
      if (role === "hr") {
        navigate("/hr-dashboard");
      } else if (role === "employee") {
        navigate("/dashboard-employee");
      } else {
        toast.error("Invalid user role.");
      }
    } catch (err) {
      toast.error(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRedirectToReset = () => {
    navigate("/change-expired-password");
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-blue-50 to-blue-100 flex items-center justify-center px-4">
      <div className="bg-white shadow-lg rounded-xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">ChronoTrack Login</h1>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              className="w-full mt-1 px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              className="w-full mt-1 px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition duration-200"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {expiredTokenDetected && (
          <div className="mt-4 text-center">
            <button
              onClick={handleRedirectToReset}
              className="w-full mt-2 bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition duration-200"
            >
              Reset Expired Password
            </button>
          </div>
        )}

        <div className="mt-4 text-sm text-center text-gray-600">
          Forgot password? Contact HR or use the{" "}
          <a
            href="/reset-password"
            className="text-blue-600 hover:underline font-medium"
          >
            reset form
          </a>
          .
        </div>
      </div>
    </div>
  );
}
