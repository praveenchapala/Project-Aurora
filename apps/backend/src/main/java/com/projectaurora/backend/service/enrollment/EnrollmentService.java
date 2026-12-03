
package com.projectaurora.backend.service.enrollment;

import java.util.List;

import com.projectaurora.backend.dto.enrollment.EnrollmentResponse;
import com.projectaurora.backend.entity.User;

public interface EnrollmentService {

    // Enroll a student in a published course
    EnrollmentResponse enroll(Long courseId, User student);

    // Retrieve the authenticated student's enrollments
    List<EnrollmentResponse> getMyEnrollments(Long studentId);

    // Retrieve enrollments for an instructor's courses
    List<EnrollmentResponse> getInstructorEnrollments(Long instructorId);

    // Check whether a student is enrolled in a course
    boolean isEnrolled(Long courseId, Long studentId);
}
