import { Navigate } from "react-router-dom";

export const ProtectedRoute = ({ user, loading, children }) => {
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

export const PublicRoute = ({ user, loading, children }) => {
  if (loading) return <p>Loading...</p>;
  if (user) return <Navigate to="/chat" replace />;
  return children;
};
