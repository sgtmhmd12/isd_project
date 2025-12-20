import { useEffect, useState } from "react";
import axios from "axios";
import {
  PiggyBank,
  Clock,
  AlarmClock,
  Timer,
  DollarSign,
  MinusCircle,
  FileText,
} from "lucide-react";
import { motion } from "framer-motion";

export default function PayrollSummaryCard({ email }) {
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!email) return;

    const token = localStorage.getItem("token");
    if (!token) {
      console.error(" No token found in localStorage.");
      return;
    }

    setLoading(true);
    axios
      .get(`/hr/payroll-summary/${encodeURIComponent(email)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        console.log(" Payroll data received:", res.data);
        setPayroll(res.data);
      })
      .catch((err) => {
        console.error(" Failed to fetch payroll summary:", err);
        setPayroll(null);
      })
      .finally(() => setLoading(false));
  }, [email]);

  if (!email) return null;
  if (loading) return <div className="card p-4">Loading payroll...</div>;
  if (!payroll) return <div className="card p-4">No payroll data available.</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card p-6 rounded-2xl shadow-md w-full bg-white max-w-2xl mx-auto"
    >
      <h2 className="text-xl font-semibold mb-1 flex items-center gap-2">
        <FileText className="w-5 h-5 text-blue-500" />
        Payroll Summary
      </h2>
      <p className="text-sm text-gray-500 mb-4">{payroll.month}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <InfoRow icon={<PiggyBank />} label="Base Salary" value={`$${payroll.base_salary}`} />
        <InfoRow icon={<Clock />} label="Total Worked" value={payroll.total_worked_hours} />
        <InfoRow icon={<AlarmClock />} label="Remaining Hours" value={payroll.total_remaining_hours} />
        <InfoRow icon={<Timer />} label="Overtime" value={payroll.total_overtime_hours} />
        <InfoRow icon={<DollarSign />} label="Bonus" value={`$${payroll.bonus}`} />
        <InfoRow icon={<MinusCircle />} label="Deductions" value={`$${payroll.deduction}`} />
        <div className="font-bold flex items-center gap-2 col-span-1 sm:col-span-2">
          <DollarSign className="w-4 h-4 text-green-600" title="Net Pay" />
          Net Salary:
          <span className="ml-auto text-green-600 font-semibold">${payroll.final_salary}</span>
        </div>
      </div>
    </motion.div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span title={label}>{icon}</span>
      <span className="text-gray-700">{label}:</span>
      <span className="ml-auto">{value}</span>
    </div>
  );
}
