import { useCallback, useEffect, useState, type FormEvent } from "react";

import type { Course } from "../types/api";

import {
  getMyCourses,
  createCourse,
  updateCourse,
  publishCourse,
} from "../services/courseService";

import "./InstructorPage.css";

interface CourseForm {
  title: string;
  description: string;
}

const emptyForm: CourseForm = {
  title: "",
  description: "",
};

function InstructorPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [form, setForm] = useState<CourseForm>(emptyForm);

  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyCourses();

      setCourses(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve your courses."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  function openCreateForm() {
    setEditingCourse(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(course: Course) {
    setEditingCourse(course);

    setForm({
      title: course.title,
      description: course.description,
    });

    setError("");
    setNotice("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingCourse(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Course title is required.");
      return;
    }

    if (!form.description.trim()) {
      setError("Course description is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      if (editingCourse) {
        await updateCourse(editingCourse.id, {
          title: form.title.trim(),
          description: form.description.trim(),
        });

        setNotice("Course updated successfully.");
      } else {
        await createCourse({
          title: form.title.trim(),
          description: form.description.trim(),
        });

        setNotice("Course created successfully.");
      }

      closeForm();
      await loadCourses();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to save the course."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(course: Course) {
    const action = course.published ? "publish" : "publish";

    if (
      !window.confirm(
        `Are you sure you want to ${action} "${course.title}"?`
      )
    ) {
      return;
    }

    try {
      setPublishingId(course.id);
      setError("");
      setNotice("");

      await publishCourse(course.id);

      setNotice("Course published successfully.");

      await loadCourses();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to publish the course."
      );
    } finally {
      setPublishingId(null);
    }
  }

  const publishedCount = courses.filter(
    (course) => course.published
  ).length;

  const draftCount = courses.length - publishedCount;

  return (
    <div className="instructor-page">
      <section className="instructor-welcome">
        <div>
          <span className="instructor-eyebrow">
            INSTRUCTOR PORTAL
          </span>

          <h2>Welcome to your Instructor Workspace</h2>

          <p>
            Create, manage and publish your learning content
            from one place.
          </p>
        </div>

        <button
          type="button"
          className="instructor-primary-button"
          onClick={openCreateForm}
        >
          + Create Course
        </button>
      </section>

      {notice && (
        <div className="instructor-success">
          {notice}
        </div>
      )}

      {error && (
        <div className="instructor-error">
          {error}
        </div>
      )}

      <section className="instructor-stats">
        <div className="instructor-stat-card">
          <span>Total Courses</span>
          <strong>{courses.length}</strong>
        </div>

        <div className="instructor-stat-card">
          <span>Published Courses</span>
          <strong>{publishedCount}</strong>
        </div>

        <div className="instructor-stat-card">
          <span>Draft Courses</span>
          <strong>{draftCount}</strong>
        </div>
      </section>

      <section className="instructor-courses-section">
        <div className="instructor-section-heading">
          <div>
            <h2>My Courses</h2>
            <p>Manage the courses assigned to your account.</p>
          </div>

          <button
            type="button"
            className="instructor-secondary-button"
            onClick={loadCourses}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="instructor-empty">
            Loading your courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="instructor-empty">
            <h3>No courses created yet</h3>

            <p>
              Start by creating your first course.
            </p>

            <button
              type="button"
              className="instructor-primary-button"
              onClick={openCreateForm}
            >
              Create Your First Course
            </button>
          </div>
        ) : (
          <div className="instructor-course-grid">
            {courses.map((course) => (
              <article
                className="instructor-course-card"
                key={course.id}
              >
                <div className="instructor-course-top">
                  <span className="instructor-course-id">
                    COURSE #{course.id}
                  </span>

                  <span
                    className={
                      course.published
                        ? "instructor-status published"
                        : "instructor-status draft"
                    }
                  >
                    {course.published ? "Published" : "Draft"}
                  </span>
                </div>

                <h3>{course.title}</h3>

                <p className="instructor-course-description">
                  {course.description}
                </p>

                <div className="instructor-course-meta">
                  <span>
                    Instructor: {course.instructorName}
                  </span>
                </div>

                <div className="instructor-course-actions">
                  <button
                    type="button"
                    className="instructor-secondary-button"
                    onClick={() => openEditForm(course)}
                  >
                    Edit
                  </button>

                  {!course.published && (
                    <button
                      type="button"
                      className="instructor-primary-button"
                      onClick={() => handlePublish(course)}
                      disabled={publishingId === course.id}
                    >
                      {publishingId === course.id
                        ? "Publishing..."
                        : "Publish"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {showForm && (
        <div className="instructor-modal-backdrop">
          <div
            className="instructor-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-form-title"
          >
            <div className="instructor-modal-header">
              <div>
                <h2 id="course-form-title">
                  {editingCourse
                    ? "Edit Course"
                    : "Create New Course"}
                </h2>

                <p>
                  Enter the course details below.
                </p>
              </div>

              <button
                type="button"
                className="instructor-close-button"
                onClick={closeForm}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="course-title">
                Course Title
              </label>

              <input
                id="course-title"
                type="text"
                value={form.title}
                maxLength={200}
                placeholder="Enter course title"
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
                required
              />

              <label htmlFor="course-description">
                Course Description
              </label>

              <textarea
                id="course-description"
                value={form.description}
                maxLength={10000}
                rows={6}
                placeholder="Describe what students will learn..."
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                required
              />

              <div className="instructor-form-note">
                New courses are created as unpublished courses.
                Publish them when they are ready for students.
              </div>

              {error && (
                <div className="instructor-error">
                  {error}
                </div>
              )}

              <div className="instructor-modal-actions">
                <button
                  type="button"
                  className="instructor-secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="instructor-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCourse
                      ? "Update Course"
                      : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default InstructorPage;