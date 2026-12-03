
package com.projectaurora.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.projectaurora.backend.entity.Enrollment;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    // Check whether a student is already enrolled in a course
    boolean existsByStudentIdAndCourseId(
            Long studentId,
            Long courseId
    );

    // Retrieve all enrollments belonging to a student
    List<Enrollment> findAllByStudentId(Long studentId);

    // Retrieve a specific student-course enrollment
    Optional<Enrollment> findByStudentIdAndCourseId(
            Long studentId,
            Long courseId
    );

    // Retrieve all enrollments belonging to an instructor's courses
    @Query("""
        SELECT e
        FROM Enrollment e
        JOIN FETCH e.student s
        JOIN FETCH e.course c
        LEFT JOIN FETCH c.instructor i
        WHERE c.instructor.id = :instructorId
        ORDER BY e.enrolledAt DESC
        """)
    List<Enrollment> findAllByInstructorId(
            @Param("instructorId") Long instructorId
    );

    // Delete all enrollments associated with a course
    void deleteAllByCourseId(Long courseId);
}
