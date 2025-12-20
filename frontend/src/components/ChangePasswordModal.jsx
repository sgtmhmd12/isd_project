import ChangePasswordForm from "./ChangePasswordForm";
import toast from "react-hot-toast";

export default function ChangePasswordModal({ isOpen, onClose, email }) {
  if (!isOpen) return null;

  const handleSuccess = () => {
    toast.success("Password changed successfully!");
    onClose(); // auto-close modal on success
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Change Password</h2>
        <ChangePasswordForm email={email} onSuccess={handleSuccess} />
      </div>
    </div>
  );
}
