import { useNavigate } from "react-router-dom";

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-2xl bg-white rounded-2xl shadow-xl p-8 text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">About LaundryGo</h1>
        <p className="text-gray-600 mb-6">
          Your trusted laundry service in Cebu City. We provide convenient, 
          high-quality laundry services with real-time tracking.
        </p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 bg-teal-500 text-white font-bold rounded-full hover:bg-teal-600 transition-colors"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
