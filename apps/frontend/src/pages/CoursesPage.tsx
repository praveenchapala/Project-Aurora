
import "./CoursesPage.css";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getCourses } from "../services/courseService";
import type { Course } from "../types/api";

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    getCourses()
      .then((data) => {
        if (isMounted) {
          setCourses(data);
        }
      })
      .catch(() => {
        if (isMounted) {
          setError(
            "Unable to load courses. Please try again."
          );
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

  function handleViewCourse(courseId: number) {
    navigate(`/courses/${courseId}`);
  }

  return (
    <section className="courses-page">
      <p className="courses-subtitle">
        Discover courses and continue your learning journey.
      </p>

      {loading && (
        <div className="courses-message">
          <p>Loading courses...</p>
        </div>
      )}

      {!loading && error && (
        <div className="courses-message courses-error">
          <h2>Something went wrong</h2>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="courses-empty">
          <div className="empty-icon">📚</div>

          <h2>No courses available yet</h2>

          <p>
            New courses will appear here when they are published.
          </p>
        </div>
      )}

      {!loading && !error && courses.length > 0 && (
        <div className="courses-grid">
          {courses.map((course) => (
            <article
              className="course-card"
              key={course.id}
            >
              <div className="course-card-content">
                <span className="course-tag">
                  COURSE
                </span>

                <h2>{course.title}</h2>

                <p className="course-description">
                  {course.description}
                </p>

                <p className="course-instructor">
                  Instructor: {course.instructorName}
                </p>
              </div>

              <button
                className="course-button"
                type="button"
                onClick={() => handleViewCourse(course.id)}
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
