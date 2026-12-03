
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import { getCourses } from "../services/courseService";
import {
  checkEnrollment,
  enrollInCourse,
} from "../services/enrollmentService";

import type { Course } from "../types/api";

export default function CourseDetailsPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [enrolled, setEnrolled] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentMessage, setEnrollmentMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadCourse() {
      setLoading(true);
      setCheckingEnrollment(true);
      setError("");
      setEnrollmentMessage("");

      try {
        const courses = await getCourses();

        const selectedCourse = courses.find(
          (item) => item.id === Number(courseId)
        );

        if (!isMounted) return;

        if (!selectedCourse) {
          setError("Course not found.");
          setCourse(null);
          return;
        }

        setCourse(selectedCourse);

        const enrollmentStatus = await checkEnrollment(
          selectedCourse.id
        );

        if (isMounted) {
          setEnrolled(enrollmentStatus);
        }
      } catch {
        if (isMounted) {
          setError("Unable to load course details.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          setCheckingEnrollment(false);
        }
      }
    }

    if (!courseId || !Number.isInteger(Number(courseId))) {
      setError("Invalid course ID.");
      setLoading(false);
      setCheckingEnrollment(false);
    } else {
      loadCourse();
    }

    return () => {
      isMounted = false;
    };
  }, [courseId]);

  async function handleEnrollment() {
    if (!course) return;

    setEnrolling(true);
    setEnrollmentMessage("");

    try {
      await enrollInCourse(course.id);
      setEnrolled(true);
      setEnrollmentMessage("You have successfully enrolled in this course.");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message ||
          "Unable to enroll in this course.";

        setEnrollmentMessage(message);
      } else {
        setEnrollmentMessage("Something went wrong. Please try again.");
      }
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return (
      <section className="course-details">
        <p>Loading course details...</p>
      </section>
    );
  }

  if (error || !course) {
    return (
      <section className="course-details">
        <h2>Course unavailable</h2>
        <p>{error || "Course not found."}</p>

        <button
          type="button"
          onClick={() => navigate("/courses")}
        >
          Back to Courses
        </button>
      </section>
    );
  }

  return (
    <section className="course-details">
      <button
        type="button"
        onClick={() => navigate("/courses")}
      >
        ← Back to Courses
      </button>

      <div className="course-details-card">
        <span className="course-tag">COURSE</span>

        <h1>{course.title}</h1>

        <p>{course.description}</p>

        <p>
          <strong>Instructor:</strong>{" "}
          {course.instructorName}
        </p>

        <p>
          <strong>Course ID:</strong> {course.id}
        </p>

        <div className="enrollment-section">
          {checkingEnrollment ? (
            <p>Checking enrollment status...</p>
          ) : enrolled ? (
            <div>
              <p className="enrollment-success">
                You are enrolled in this course.
              </p>

              <button
                type="button"
                onClick={() => navigate("/my-courses")}
              >
                Go to My Courses
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="course-button"
              onClick={handleEnrollment}
              disabled={enrolling || !course.published}
            >
              {enrolling
                ? "Enrolling..."
                : course.published
                  ? "Enroll Now"
                  : "Course Not Published"}
            </button>
          )}

          {enrollmentMessage && (
            <p role="status">{enrollmentMessage}</p>
          )}
        </div>
      </div>
    </section>
  );
}
