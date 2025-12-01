// // client/src/routes/RouteWrappers.jsx

// import { Navigate } from "react-router-dom";

// export const ProtectedRoute = ({ user, loading, children }) => {
//   if (loading) return <p>Loading...</p>;
//   if (!user) return <Navigate to="/login" replace />;
//   return children;
// };

// export const PublicRoute = ({ user, loading, children }) => {
//   if (loading) return <p>Loading...</p>;
//   if (user) return <Navigate to="/chat" replace />;
//   return children;
// };
// client/src/routes/RouteWrappers.jsx
// client/src/routes/RouteWrappers.jsx
import { Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

// Only accessible if user is logged in
export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

// Always accessible, even if user is logged in
export const PublicRoute = ({ children }) => {
  return children; // do not redirect logged-in users
};

