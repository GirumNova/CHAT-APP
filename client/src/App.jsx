// client/src/App.jsx
// import React from "react";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// import { AuthProvider, AuthContext } from "./context/AuthContext";
// import Signup from "./pages/Signup";
// import Login from "./pages/Login";
// import Chat from "./pages/Chat";
// import EditProfile from "./components/profile/EditProfile";
// import EditProfilePage from "./pages/EditProfilePage";

// function ProtectedRoute({ children }) {
//   const { user } = React.useContext(AuthContext);
//   return user ? children : <Navigate to="/login" replace />;
// }


// export default function App() { 
//   return (
//     <AuthProvider>
//      <BrowserRouter>
//         <Routes>
//           <Route path="/" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
//           <Route path="/login" element={<Login />} />
//           <Route path="/signup" element={<Signup />} />
//           <Route path="/edit-profile" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
          
//         </Routes>
//       </BrowserRouter>
//     </AuthProvider>
//   );
// }
// client/src/App.jsx
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, AuthContext } from "./context/AuthContext";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Chat from "./pages/Chat";
import EditProfilePage from "./pages/EditProfilePage";

function ProtectedRoute({ children }) {
  const { user, loading } = React.useContext(AuthContext);

  // While checking authentication
  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user } = React.useContext(AuthContext);
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* protected pages */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />

          <Route
            path="/edit-profile"
            element={
              <ProtectedRoute>
                <EditProfilePage />
              </ProtectedRoute>
            }
          />

          {/* public pages */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/signup"
            element={
              <PublicRoute>
                <Signup />
              </PublicRoute>
            }
          />

          {/* fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

