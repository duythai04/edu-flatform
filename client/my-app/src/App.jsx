import { useContext, useEffect, useState } from "react";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthContext } from "./contexts/AuthContext";

import Navbar from "./components/Common/Navbar/Navbar";
import Sidebar from "./components/Common/Sidebar/Sidebar";

import Home from "./pages/Home/Home";
import CreateClass from "./pages/CreateClass/CreateClass";
import AuthMain from "./pages/Auth/Auth";
import JoinClass from "./pages/JoinClass/JoinClass";
import ClassroomDetail from "./pages/ClassroomDetail/ClassDetail";
import AssignmentDetail from "./pages/AssignmentDetail/AssignmentDetail";
import SubmissionList from "./pages/SubmissionList/SubmissionList";
import NotificationPage from "./pages/NotificationPage/NotificationPage";

import "./App.css";

function AppLayout() {
  const { logout } = useContext(AuthContext);

  const [isSidebarOpen, setSidebarOpen] = useState(
    () => window.innerWidth > 1024,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1025px)");

    const handleChange = (event) => {
      setSidebarOpen(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  const closeSidebar = () => {
    if (window.innerWidth <= 1024) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="app-layout">
      <Navbar
        onToggleSidebar={toggleSidebar}
        isSidebarOpen={isSidebarOpen}
        onLogout={logout}
      />

      <div className="app-container">
        <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

        <main
          className={`main-content ${
            isSidebarOpen ? "sidebar-open" : "sidebar-closed"
          }`}
        >
          <div className="page-container">
            <Routes>
              <Route path="/" element={<Home />} />

              <Route path="/create-class" element={<CreateClass />} />

              <Route path="/join-class" element={<JoinClass />} />

              <Route path="/class/:id" element={<ClassroomDetail />} />

              <Route path="/assignment/:id" element={<AssignmentDetail />} />

              <Route path="/notifications" element={<NotificationPage />} />

              <Route
                path="/assignment/:id/submissions"
                element={<SubmissionList />}
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const { token, user, login } = useContext(AuthContext);

  return (
    <Router>
      <Routes>
        <Route
          path="/auth"
          element={
            token ? (
              <Navigate to="/" replace />
            ) : (
              <AuthMain onLoginSuccess={login} />
            )
          }
        />

        <Route
          path="*"
          element={
            token && user ? (
              <AppLayout key={user.id} />
            ) : (
              <Navigate to="/auth" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
