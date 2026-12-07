import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import UserLayout from "../layouts/UserLayout";
import AdminLayout from "../layouts/AdminLayout";
import ProtectedRoute from "../components/navigation/ProtectedRoute";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import Dashboard from "../pages/user/Dashboard";
import SetupChecklist from "../pages/user/SetupChecklist";
import Kyc from "../pages/user/Kyc";
import Transactions from "../pages/user/Transactions";
import Destinations from "../pages/user/Destinations";
import WalletDetail from "../pages/user/WalletDetail";
import BeneficiaryDetail from "../pages/user/BeneficiaryDetail";
import SplitRules from "../pages/user/SplitRules";
import Profile from "../pages/user/Profile";
import AdminLogin from "../pages/admin/AdminLogin";
import AdminDashboard from "../pages/admin/AdminDashboard";
import ManageUsers from "../pages/admin/ManageUsers";
import UserDetail from "../pages/admin/UserDetail";
import AdminSettings from "../pages/admin/AdminSettings";

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/" element={null} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        <Route element={<ProtectedRoute role="user" />}>
          <Route element={<UserLayout />}>
            <Route path="/dashboard" element={<Dashboard />}>
              <Route path="setup" element={<SetupChecklist />} />
            </Route>
            <Route path="/kyc" element={<Kyc />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/destination" element={<Destinations />} />
            <Route path="/destination/wallets/:id" element={<WalletDetail />} />
            <Route path="/destination/beneficiaries/:id" element={<BeneficiaryDetail />} />
            <Route path="/split-rules" element={<SplitRules />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />

        <Route element={<ProtectedRoute role="admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<ManageUsers />} />
            <Route path="/admin/users/:id" element={<UserDetail />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
