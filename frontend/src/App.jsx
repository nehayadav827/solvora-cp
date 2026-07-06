import { Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Compiler from "./pages/Compiler";
import Problems from "./pages/Problems";
import ProblemDetail from "./pages/ProblemDetail";
import Dashboard from "./pages/Dashboard";
import Leaderboard from "./pages/Leaderboard";
import Navbar from "./components/common/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuthStore } from "./store/authStore";
import Contests from "./pages/Contests";
import ContestDetail from "./pages/ContestDetail";
import AdminPanel from "./pages/AdminPanel";
import AdminProblemForm from "./pages/AdminProblemForm";
import AdminContestForm from "./pages/AdminContestForm";
import VerifyOTP from "./pages/VerifyOTP";

function App() {
  const initAuth = useAuthStore((state) => state.initAuth);

  useEffect(() => {
    initAuth();
  }, []);

  return (
    <>
      <Navbar />
      <div className="main-content">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Public */}
          <Route path="/problems" element={<Problems />} />
          <Route path="/problems/:slug" element={<ProblemDetail />} />
          <Route path="/leaderboard" element={<Leaderboard />} />

          {/* Protected */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/compiler" element={<ProtectedRoute><Compiler /></ProtectedRoute>} />

          <Route path="/contests" element={<Contests />} />
<Route path="/contests/:slug" element={<ContestDetail />} />

<Route path="/admin" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />
<Route path="/admin/problems/new" element={<ProtectedRoute><AdminProblemForm /></ProtectedRoute>} />
<Route path="/admin/problems/edit/:slug" element={<ProtectedRoute><AdminProblemForm /></ProtectedRoute>} />
<Route path="/admin/contests/new" element={<ProtectedRoute><AdminContestForm /></ProtectedRoute>} />

<Route path="/verify-otp" element={<VerifyOTP />} />

        </Routes>
      </div>
    </>
  );
}

export default App;