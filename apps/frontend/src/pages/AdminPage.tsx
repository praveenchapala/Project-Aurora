
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import api from "../services/api";
import type { ApiResponse, Course, UserRole } from "../types/api";
import "./AdminPage.css";

type AdminUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  active: boolean;
  emailVerified: boolean;
  roles: UserRole[];
};

type AdminInstructor = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

type Overview = {
  totalUsers: number;
  activeUsers: number;
  instructors: number;
  students: number;
  admins: number;
  totalCourses: number;
  publishedCourses: number;
  unpublishedCourses: number;
  totalEnrollments: number;
};

type Tab = "overview" | "users" | "courses";

type CourseForm = {
  title: string;
  description: string;
  instructorId: string;
};

const emptyForm: CourseForm = {
  title: "",
  description: "",
  instructorId: "",
};

export default function AdminPage() {
  const location = useLocation();

  const [tab, setTab] = useState<Tab>(() =>
    location.pathname.endsWith("/users")
      ? "users"
      : location.pathname.endsWith("/courses")
        ? "courses"
        : "overview"
  );

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<AdminInstructor[]>([]);
  const [stats, setStats] = useState<Overview | null>(null);

  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseForm>(emptyForm);
  const [savingCourse, setSavingCourse] = useState(false);

  const loadOverview = useCallback(async () => {
    const { data } = await api.get<ApiResponse<Overview>>(
      "/api/admin/overview"
    );
    setStats(data.data);
  }, []);

  const loadUsers = useCallback(async () => {
    const { data } = await api.get<ApiResponse<AdminUser[]>>(
      "/api/admin/users"
    );
    setUsers(data.data);
  }, []);

  const loadCourses = useCallback(async () => {
    const { data } = await api.get<ApiResponse<Course[]>>(
      "/api/admin/courses"
    );
    setCourses(data.data);
  }, []);

  const loadInstructors = useCallback(async () => {
    const { data } = await api.get<ApiResponse<AdminInstructor[]>>(
      "/api/admin/instructors"
    );
    setInstructors(data.data);
  }, []);

  const refreshCourseData = useCallback(async () => {
    await Promise.all([loadCourses(), loadOverview()]);
  }, [loadCourses, loadOverview]);

  useEffect(() => {
    setTab(
      location.pathname.endsWith("/users")
        ? "users"
        : location.pathname.endsWith("/courses")
          ? "courses"
          : "overview"
    );
  }, [location.pathname]);

  useEffect(() => {
    setError("");

    const load =
      tab === "overview"
        ? loadOverview
        : tab === "users"
          ? loadUsers
          : async () => {
              await Promise.all([loadCourses(), loadInstructors()]);
            };

    void load().catch(() =>
      setError("Unable to load data. Check the backend and your admin session.")
    );
  }, [tab, loadOverview, loadUsers, loadCourses, loadInstructors]);

  function openCreateCourse() {
    setEditingCourse(null);
    setCourseForm(emptyForm);
    setError("");
    setNotice("");
    setShowCourseModal(true);
  }

  function openEditCourse(course: Course) {
    setEditingCourse(course);
    setCourseForm({
      title: course.title,
      description: course.description || "",
      instructorId: String(course.instructorId),
    });
    setError("");
    setNotice("");
    setShowCourseModal(true);
  }

  function closeCourseModal() {
    if (savingCourse) return;
    setShowCourseModal(false);
    setEditingCourse(null);
    setCourseForm(emptyForm);
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const title = courseForm.title.trim();
    const description = courseForm.description.trim();
    const instructorId = Number(courseForm.instructorId);

    if (!title) {
      setError("Course title is required.");
      return;
    }

    if (title.length > 200) {
      setError("Course title cannot exceed 200 characters.");
      return;
    }

    if (description.length > 10000) {
      setError("Description cannot exceed 10,000 characters.");
      return;
    }

    if (!instructorId || !instructors.some((i) => i.id === instructorId)) {
      setError("Please select a valid instructor.");
      return;
    }

    const payload = {
      title,
      description,
      instructorId,
    };

    setSavingCourse(true);

    try {
      if (editingCourse) {
        await api.put(
          `/api/admin/courses/${editingCourse.id}`,
          payload
        );
        setNotice(`"${title}" updated successfully.`);
      } else {
        await api.post("/api/admin/courses", payload);
        setNotice(`"${title}" created successfully. It is currently unpublished.`);
      }

      setShowCourseModal(false);
      setEditingCourse(null);
      setCourseForm(emptyForm);

      await refreshCourseData();
    } catch (err: any) {
      const serverMessage = err?.response?.data?.message;
      setError(
        typeof serverMessage === "string"
          ? serverMessage
          : "Could not save the course. Please try again."
      );
    } finally {
      setSavingCourse(false);
    }
  }

  async function toggleUser(user: AdminUser) {
    const currentUserId = Number(
      JSON.parse(localStorage.getItem("aurora_user") || "{}").id
    );

    if (user.id === currentUserId) {
      setError("You cannot deactivate the account you are currently using.");
      return;
    }

    setBusy(`user-${user.id}`);
    setError("");
    setNotice("");

    try {
      await api.patch(`/api/admin/users/${user.id}/status`, {
        active: !user.active,
      });

      await Promise.all([loadUsers(), loadOverview()]);
      setNotice(
        `${user.email} ${user.active ? "deactivated" : "activated"}.`
      );
    } catch {
      setError("Could not update this account.");
    } finally {
      setBusy(null);
    }
  }

  async function toggleCourse(course: Course) {
    setBusy(`course-${course.id}`);
    setError("");
    setNotice("");

    try {
      await api.patch(
        `/api/admin/courses/${course.id}/publication`,
        { published: !course.published }
      );

      await refreshCourseData();

      setNotice(
        `"${course.title}" ${course.published ? "unpublished" : "published"}.`
      );
    } catch {
      setError("Could not update course publication status.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteCourse(course: Course) {
    if (
      !window.confirm(
        `Delete "${course.title}"? Its enrollment records will also be deleted. This cannot be undone.`
      )
    ) {
      return;
    }

    setBusy(`course-${course.id}`);
    setError("");
    setNotice("");

    try {
      await api.delete(`/api/admin/courses/${course.id}`);
      await refreshCourseData();
      setNotice(`"${course.title}" deleted.`);
    } catch {
      setError("Could not delete this course.");
    } finally {
      setBusy(null);
    }
  }

  const filteredUsers = users.filter((u) =>
    `${u.firstName} ${u.lastName} ${u.email} ${u.roles.join(" ")}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredCourses = courses.filter((c) =>
    `${c.title} ${c.instructorName}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="admin-page">
      <div className="admin-intro">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h2>Platform management</h2>
          <p>Manage accounts, courses and platform activity.</p>
        </div>
      </div>

      <div className="admin-tabs" role="tablist">
        <button
          className={tab === "overview" ? "selected" : ""}
          onClick={() => {
            setTab("overview");
            setSearch("");
          }}
        >
          Platform Overview
        </button>

        <button
          className={tab === "users" ? "selected" : ""}
          onClick={() => {
            setTab("users");
            setSearch("");
          }}
        >
          User Management
        </button>

        <button
          className={tab === "courses" ? "selected" : ""}
          onClick={() => {
            setTab("courses");
            setSearch("");
          }}
        >
          Course Management
        </button>
      </div>

      {error && <div className="admin-alert error">{error}</div>}
      {notice && <div className="admin-alert success">{notice}</div>}

      {tab === "overview" && (
        <>
          <div className="admin-section-heading">
            <div>
              <h3>Platform Overview</h3>
              <p>Live totals retrieved from PostgreSQL.</p>
            </div>
            <button
              className="admin-secondary"
              onClick={() => void loadOverview()}
            >
              Refresh
            </button>
          </div>

          {stats ? (
            <div className="stats-grid">
              {[
                ["Total users", stats.totalUsers],
                ["Active users", stats.activeUsers],
                ["Students", stats.students],
                ["Instructors", stats.instructors],
                ["Administrators", stats.admins],
                ["Total courses", stats.totalCourses],
                ["Published courses", stats.publishedCourses],
                ["Unpublished courses", stats.unpublishedCourses],
                ["Enrollments", stats.totalEnrollments],
              ].map(([label, value]) => (
                <article className="stat-card" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
          ) : (
            <p className="admin-loading">Loading platform statistics…</p>
          )}
        </>
      )}

      {tab === "users" && (
        <>
          <div className="admin-section-heading">
            <div>
              <h3>User Management</h3>
              <p>{users.length} registered accounts</p>
            </div>

            <div className="admin-tools">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or role"
              />
              <button
                className="admin-secondary"
                onClick={() => void loadUsers()}
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((u) => {
                  const currentUserId = Number(
                    JSON.parse(localStorage.getItem("aurora_user") || "{}").id
                  );
                  const isCurrentUser = u.id === currentUserId;

                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.firstName} {u.lastName}</strong>
                        <small>ID #{u.id}</small>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <div className="role-tags">
                          {u.roles.map((r) => <span key={r}>{r}</span>)}
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${u.active ? "active" : "inactive"}`}>
                          {u.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          disabled={busy === `user-${u.id}` || isCurrentUser}
                          title={isCurrentUser ? "You cannot deactivate your own account" : undefined}
                          className={u.active ? "admin-danger" : "admin-action"}
                          onClick={() => void toggleUser(u)}
                        >
                          {busy === `user-${u.id}`
                            ? "Saving…"
                            : u.active
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="admin-empty">
                      No users match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "courses" && (
        <>
          <div className="admin-section-heading">
            <div>
              <h3>Course Management</h3>
              <p>{courses.length} courses across the platform</p>
            </div>

            <div className="admin-tools">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search course or instructor"
              />

              <button
                className="admin-secondary"
                onClick={() => {
                  void Promise.all([loadCourses(), loadInstructors()]);
                }}
              >
                Refresh
              </button>

              <button
                className="admin-primary"
                onClick={openCreateCourse}
              >
                + Create Course
              </button>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Instructor</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.title}</strong>
                      <small>Course #{c.id}</small>
                    </td>
                    <td>{c.instructorName}</td>
                    <td>
                      <span className={`status-pill ${c.published ? "active" : "inactive"}`}>
                        {c.published ? "Published" : "Unpublished"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          disabled={busy === `course-${c.id}`}
                          className="admin-secondary"
                          onClick={() => openEditCourse(c)}
                        >
                          Edit
                        </button>

                        <button
                          disabled={busy === `course-${c.id}`}
                          className="admin-action"
                          onClick={() => void toggleCourse(c)}
                        >
                          {busy === `course-${c.id}`
                            ? "Saving…"
                            : c.published
                              ? "Unpublish"
                              : "Publish"}
                        </button>

                        <button
                          disabled={busy === `course-${c.id}`}
                          className="admin-danger"
                          onClick={() => void deleteCourse(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredCourses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="admin-empty">
                      No courses match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showCourseModal && (
        <div
          className="course-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCourseModal();
          }}
        >
          <div
            className="course-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-modal-title"
          >
            <div className="course-modal-header">
              <div>
                <p className="eyebrow">COURSE MANAGEMENT</p>
                <h3 id="course-modal-title">
                  {editingCourse ? "Edit Course" : "Create Course"}
                </h3>
                <p>
                  {editingCourse
                    ? "Update course details and instructor."
                    : "Add a course and assign an instructor."}
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={closeCourseModal}
                disabled={savingCourse}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveCourse}>
              <label htmlFor="course-title">Course title *</label>
              <input
                id="course-title"
                value={courseForm.title}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, title: e.target.value })
                }
                placeholder="e.g. Java Programming"
                maxLength={200}
                required
              />

              <label htmlFor="course-description">Description</label>
              <textarea
                id="course-description"
                value={courseForm.description}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, description: e.target.value })
                }
                placeholder="Describe what students will learn..."
                maxLength={10000}
                rows={5}
              />

              <label htmlFor="course-instructor">Assign instructor *</label>
              <select
                id="course-instructor"
                value={courseForm.instructorId}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, instructorId: e.target.value })
                }
                required
              >
                <option value="">Select an instructor</option>
                {instructors.map((instructor) => (
                  <option key={instructor.id} value={instructor.id}>
                    {instructor.firstName} {instructor.lastName} ({instructor.email})
                  </option>
                ))}
              </select>

              {instructors.length === 0 && (
                <p className="course-form-hint">
                  No active instructors are available. Add or activate an instructor first.
                </p>
              )}

              {!editingCourse && (
                <p className="course-form-hint">
                  New courses are created as unpublished. You can publish them after creation.
                </p>
              )}

              <div className="course-modal-actions">
                <button
                  type="button"
                  className="admin-secondary"
                  onClick={closeCourseModal}
                  disabled={savingCourse}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary"
                  disabled={savingCourse || instructors.length === 0}
                >
                  {savingCourse
                    ? "Saving…"
                    : editingCourse
                      ? "Save Changes"
                      : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
