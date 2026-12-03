
package com.projectaurora.backend.service.enrollment;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.projectaurora.backend.dto.enrollment.EnrollmentResponse;
import com.projectaurora.backend.entity.Course;
import com.projectaurora.backend.entity.Enrollment;
import com.projectaurora.backend.entity.EnrollmentStatus;
import com.projectaurora.backend.entity.User;
import com.projectaurora.backend.exception.CourseNotPublishedException;
import com.projectaurora.backend.exception.DuplicateEnrollmentException;
import com.projectaurora.backend.exception.ResourceNotFoundException;
import com.projectaurora.backend.repository.CourseRepository;
import com.projectaurora.backend.repository.EnrollmentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EnrollmentServiceImpl implements EnrollmentService {

    private static final String ENROLLMENT_CONSTRAINT =
            "uq_enrollments_student_course";

    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;

    /**
     * Enroll an authenticated student in a published course.
     */
    @Override
    @Transactional
    public EnrollmentResponse enroll(Long courseId, User student) {

        // Validate authenticated student
        if (student == null || student.getId() == null) {
            throw new IllegalArgumentException(
                    "Authenticated student is required"
            );
        }

        // Validate course ID
        if (courseId == null || courseId <= 0) {
            throw new IllegalArgumentException(
                    "Valid course ID is required"
            );
        }

        // Retrieve course
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Course not found with id: " + courseId
                ));

        // Check course publication status
        if (!Boolean.TRUE.equals(course.getPublished())) {
            throw new CourseNotPublishedException(
                    "Enrollment is allowed only for published courses"
            );
        }

        // Check existing enrollment
        boolean alreadyEnrolled =
                enrollmentRepository.existsByStudentIdAndCourseId(
                        student.getId(),
                        courseId
                );

        if (alreadyEnrolled) {
            throw new DuplicateEnrollmentException(
                    "You are already enrolled in this course"
            );
        }

        // Create enrollment
        Enrollment enrollment = Enrollment.builder()
                .student(student)
                .course(course)
                .enrolledAt(LocalDateTime.now())
                .status(EnrollmentStatus.ACTIVE)
                .build();

        // Save enrollment and handle concurrent duplicate requests
        try {

            Enrollment savedEnrollment =
                    enrollmentRepository.saveAndFlush(enrollment);

            return mapToResponse(savedEnrollment);

        } catch (DataIntegrityViolationException exception) {

            if (isDuplicateEnrollmentConstraint(exception)) {
                throw new DuplicateEnrollmentException(
                        "You are already enrolled in this course"
                );
            }

            throw exception;
        }
    }

    /**
     * Retrieve all enrollments belonging to a student.
     */
    @Override
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(Long studentId) {

        validateId(studentId, "Student");

        return enrollmentRepository.findAllByStudentId(studentId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Retrieve all enrollments belonging to an instructor's courses.
     */
    @Override
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getInstructorEnrollments(
            Long instructorId) {

        validateId(instructorId, "Instructor");

        return enrollmentRepository.findAllByInstructorId(instructorId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Check whether a student is enrolled in a course.
     */
    @Override
    @Transactional(readOnly = true)
    public boolean isEnrolled(Long courseId, Long studentId) {

        validateId(courseId, "Course");
        validateId(studentId, "Student");

        // Verify course existence
        if (!courseRepository.existsById(courseId)) {
            throw new ResourceNotFoundException(
                    "Course not found with id: " + courseId
            );
        }

        return enrollmentRepository.existsByStudentIdAndCourseId(
                studentId,
                courseId
        );
    }

    /**
     * Validate a database entity ID.
     */
    private void validateId(Long id, String entityName) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "Valid " + entityName.toLowerCase() + " ID is required"
            );
        }
    }

    /**
     * Convert Enrollment entity into EnrollmentResponse DTO.
     */
    private EnrollmentResponse mapToResponse(Enrollment enrollment) {

        Course course = enrollment.getCourse();

        User instructor = course.getInstructor();

        String instructorName = null;

        if (instructor != null) {

            instructorName = Stream.of(
                            instructor.getFirstName(),
                            instructor.getLastName()
                    )
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(name -> !name.isEmpty())
                    .collect(Collectors.joining(" "));

            if (instructorName.isEmpty()) {
                instructorName = null;
            }
        }

        return EnrollmentResponse.builder()
                .id(enrollment.getId())
                .courseId(course.getId())
                .courseTitle(course.getTitle())
                .instructorName(instructorName)
                .enrolledAt(enrollment.getEnrolledAt())
                .status(enrollment.getStatus())
                .build();
    }

    /**
     * Identify whether a database constraint violation
     * was caused by duplicate enrollment.
     */
    private boolean isDuplicateEnrollmentConstraint(
            DataIntegrityViolationException exception) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause instanceof ConstraintViolationException hibernateException) {

                if (ENROLLMENT_CONSTRAINT.equals(
                        hibernateException.getConstraintName())) {
                    return true;
                }
            }

            String message = cause.getMessage();

            if (message != null &&
                    message.contains(ENROLLMENT_CONSTRAINT)) {
                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }
}
