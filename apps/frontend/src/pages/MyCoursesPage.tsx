
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import { getMyEnrollments } from "../services/enrollmentService";
import type { Enrollment } from "../types/api";

import "./CoursesPage.css";

export default function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    getMyEnrollments()
      .then((data) => {
        if (isMounted) {
          setEnrollments(data);
        }
      })
      .catch((error) => {
        if (isMounted) {
          if (axios.isAxiosError(error)) {
            setError(
              error.response?.data?.message ||
              "Unable to load your enrolled courses."
            );
          } else {
            setError("Something went wrong.");
          }
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="courses-page">
      <div className="courses-heading">
        <div>
          <p className="section-label">MY LEARNING</p>
          <h1>My Courses</h1>
          <p className="courses-subtitle">
            Continue learning from your enrolled courses.
          </p>
        </div>
      </div>

      {loading && (
        <div className="courses-message">
          <p>Loading your courses...</p>
        </div>
      )}

      {!loading && error && (
        <div className="courses-message courses-error">
          <h2>Something went wrong</h2>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && enrollments.length === 0 && (
        <div className="courses-empty">
          <div className="empty-icon">📚</div>

          <h2>No enrolled courses yet</h2>

          <p>Explore the available courses and enroll to get started.</p>

          <button
            type="button"
            className="course-button"
            onClick={() => navigate("/courses")}
          >
            Explore Courses
          </button>
        </div>
      )}

      {!loading && !error && enrollments.length > 0 && (
        <div className="courses-grid">
          {enrollments.map((enrollment) => (
            <article
              className="course-card"
              key={enrollment.id}
            >
              <div className="course-card-content">
                <span className="course-tag">
                  {enrollment.status}
                </span>

                <h2>{enrollment.courseTitle}</h2>

                <p className="course-instructor">
                  Instructor: {enrollment.instructorName || "Not assigned"}
                </p>

                <p className="course-description">
                  Enrolled on:{" "}
                  {new Date(enrollment.enrolledAt).toLocaleDateString()}
                </p>
              </div>

              <button
                type="button"
                className="course-button"
                onClick={() => navigate(`/courses/${enrollment.courseId}`)}
              >
                View Course
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
