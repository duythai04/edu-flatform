import { useContext, useEffect, useState } from "react";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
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
import LandingPage from "./pages/LandingPage/LandingPage";
import Attendance from "./pages/Attendance/Attendance";
import Calendar from "./pages/Calendar/Calendar";
import Students from "./pages/Students/Students";
import { AttendanceCheckIn } from "./pages/Attendance/AttendanceQr";
import Assignments from "./pages/Assignments/Assignments";
import Grading from "./pages/Grading/Grading";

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
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const { token, user, login } = useContext(AuthContext);

  const isAuthenticated = Boolean(token && user);

  const isTeacher = String(user?.role ?? "").toLowerCase() === "teacher";

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <AuthMain
                key="login"
                initialView="LOGIN"
                onLoginSuccess={login}
              />
            )
          }
        />

        <Route
          path="/register"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <AuthMain
                key="register"
                initialView="ROLE_SELECT"
                onLoginSuccess={login}
              />
            )
          }
        />

        <Route path="/auth" element={<Navigate to="/login" replace />} />

        <Route
          path="/attendance/check-in"
          element={
            isAuthenticated ? (
              <AttendanceCheckIn key={user.id} />
            ) : (
              <AuthMain
                key="attendance-check-in"
                initialView="LOGIN"
                onLoginSuccess={login}
              />
            )
          }
        />

        {isAuthenticated ? (
          <Route element={<AppLayout key={user.id} />}>
            <Route path="/" element={<Home />} />

            <Route path="/create-class" element={<CreateClass />} />

            <Route path="/join-class" element={<JoinClass />} />

            <Route path="/class/:id" element={<ClassroomDetail />} />

            <Route path="/assignment/:id" element={<AssignmentDetail />} />

            <Route path="/assignments" element={<Assignments />} />

            <Route
              path="/grading"
              element={
                isTeacher ? <Grading /> : <Navigate to="/assignments" replace />
              }
            />

            <Route
              path="/assignment/:id/submissions"
              element={
                isTeacher ? (
                  <SubmissionList />
                ) : (
                  <Navigate to="/assignments" replace />
                )
              }
            />

            <Route path="/notifications" element={<NotificationPage />} />

            <Route path="/calendar" element={<Calendar />} />

            <Route path="/attendance" element={<Attendance />} />

            <Route
              path="/students"
              element={isTeacher ? <Students /> : <Navigate to="/" replace />}
            />

            <Route
              path="/attendance/:id"
              element={
                isTeacher ? (
                  <Attendance />
                ) : (
                  <Navigate to="/attendance" replace />
                )
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        ) : (
          <>
            <Route
              path="/"
              element={
                <LandingPage loginPath="/login" registerPath="/register" />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </Router>
  );
}

export default App;
