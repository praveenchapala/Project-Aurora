
import { useState } from "react";

import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import LoginPage from "./components/LoginPage";
import CoursesPage from "./pages/CoursesPage";
import CourseDetailsPage from "./pages/CourseDetailsPage";
import MyCoursesPage from "./pages/MyCoursesPage";
import AdminPage from "./pages/AdminPage";
import InstructorPage from "./pages/InstructorPage";

import { logoutUser } from "./services/authService";

import type { User, UserRole } from "./types/api";

import "./App.css";

function getUserFromStorage(): User | null {
  const storedUser = localStorage.getItem("aurora_user");

  if (!storedUser) {
    return null;
  }

  try {
    const parsedUser = JSON.parse(storedUser) as User;

    if (!Array.isArray(parsedUser.roles)) {
      return null;
    }

    return parsedUser;
  } catch {
    localStorage.removeItem("aurora_user");
    return null;
  }
}

function getUserRole(user: User | null): UserRole | null {
  if (!user?.roles?.length) {
    return null;
  }

  // Higher privileges take precedence if multiple roles exist.
  if (user.roles.includes("ADMIN")) {
    return "ADMIN";
  }

  if (user.roles.includes("INSTRUCTOR")) {
    return "INSTRUCTOR";
  }

  if (user.roles.includes("STUDENT")) {
    return "STUDENT";
  }

  return null;
}

function getHomePath(role: UserRole | null): string {
  switch (role) {
    case "ADMIN":
      return "/admin";

    case "INSTRUCTOR":
      return "/instructor";

    case "STUDENT":
      return "/courses";

    default:
      return "/";
  }
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("aurora_token")
  );

  const [user, setUser] = useState<User | null>(() =>
    getUserFromStorage()
  );

  const role = getUserRole(user);

  function handleLoginSuccess() {
    const storedToken = localStorage.getItem("aurora_token");
    const storedUser = getUserFromStorage();

    const loggedInRole = getUserRole(storedUser);

    if (!storedToken || !storedUser || !loggedInRole) {
      logoutUser();
      setToken(null);
      setUser(null);
      return;
    }

    setToken(storedToken);
    setUser(storedUser);

    navigate(getHomePath(loggedInRole), { replace: true });
  }

  function handleLogout() {
    logoutUser();

    setToken(null);
    setUser(null);

    navigate("/", { replace: true });
  }

  if (!token || !user || !role) {
    if (token && (!user || !role)) {
      logoutUser();
      setToken(null);
      setUser(null);
    }

    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const activePath = location.pathname;

  const navigationItems = {
    STUDENT: [
      { label: "Courses", path: "/courses" },
      { label: "My Courses", path: "/my-courses" },
    ],

    INSTRUCTOR: [
      { label: "Dashboard", path: "/instructor" },
    ],

    ADMIN: [
      { label: "Platform Overview", path: "/admin" },
      { label: "User Management", path: "/admin/users" },
      { label: "Course Management", path: "/admin/courses" },
    ],
  };

  const pageTitle = (() => {
    if (role === "STUDENT") {
      if (activePath === "/my-courses") {
        return "My Courses";
      }

      if (activePath.startsWith("/courses/")) {
        return "Course Details";
      }

      return "Explore Courses";
    }

    if (role === "INSTRUCTOR") {
      return "Instructor Dashboard";
    }

    if (activePath === "/admin/users") {
      return "User Management";
    }

    if (activePath === "/admin/courses") {
      return "Course Management";
    }

    return "Admin Dashboard";
  })();

  const portalName = {
    STUDENT: "STUDENT PORTAL",
    INSTRUCTOR: "INSTRUCTOR PORTAL",
    ADMIN: "ADMIN PORTAL",
  }[role];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">A</span>
          <span>Aurora</span>
        </div>

        <nav className="navigation">
          {navigationItems[role].map((item) => (
            <button
              key={item.path}
              type="button"
              className={
                activePath === item.path ||
                (item.path === "/courses" &&
                  activePath.startsWith("/courses/"))
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>Project Aurora</span>
          <small>Learning Platform</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="page-heading">
            <p className="eyebrow">{portalName}</p>
            <h1>{pageTitle}</h1>
          </div>

          <div className="profile">
            <div className="avatar">
              {user.firstName.charAt(0).toUpperCase()}
            </div>

            <span className="profile-name">
              {user.firstName} {user.lastName}
            </span>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="page-content">
          <Routes>
            <Route
              path="/"
              element={
                <Navigate to={getHomePath(role)} replace />
              }
            />

            {/* Student routes */}
            {role === "STUDENT" && (
              <>
                <Route
                  path="/courses"
                  element={<CoursesPage />}
                />

                <Route
                  path="/courses/:courseId"
                  element={<CourseDetailsPage />}
                />

                <Route
                  path="/my-courses"
                  element={<MyCoursesPage />}
                />
              </>
            )}

            {/* Instructor routes */}
            {role === "INSTRUCTOR" && (
              <Route
                path="/instructor"
                element={<InstructorPage />}
              />
            )}

            {/* Admin routes */}
            {role === "ADMIN" && (
              <>
                <Route
                  path="/admin"
                  element={<AdminPage />}
                />

                <Route
                  path="/admin/users"
                  element={<AdminPage />}
                />

                <Route
                  path="/admin/courses"
                  element={<AdminPage />}
                />
              </>
            )}

            {/* Redirect unauthorized or unknown routes */}
            <Route
              path="*"
              element={
                <Navigate to={getHomePath(role)} replace />
              }
            />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
