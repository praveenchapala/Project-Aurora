
package com.projectaurora.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

import com.projectaurora.backend.dto.common.ApiResponse;
import com.projectaurora.backend.dto.course.CourseResponse;
import com.projectaurora.backend.entity.Course;
import com.projectaurora.backend.entity.User;
import com.projectaurora.backend.enums.RoleType;
import com.projectaurora.backend.exception.ResourceNotFoundException;
import com.projectaurora.backend.repository.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository users;
    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;
    private final UserRoleRepository userRoles;

    public record AdminUser(
        Long id,
        String firstName,
        String lastName,
        String email,
        Boolean active,
        Boolean emailVerified,
        List<String> roles
    ) {}

    public record AdminInstructor(
        Long id,
        String firstName,
        String lastName,
        String email
    ) {}

    public record AdminCourseRequest(
        String title,
        String description,
        Long instructorId
    ) {}

    public record PlatformStats(
        long totalUsers,
        long activeUsers,
        long instructors,
        long students,
        long admins,
        long totalCourses,
        long publishedCourses,
        long unpublishedCourses,
        long totalEnrollments
    ) {}

    private AdminUser userDto(User u) {
        return new AdminUser(
            u.getId(),
            u.getFirstName(),
            u.getLastName(),
            u.getEmail(),
            u.getActive(),
            u.getEmailVerified(),
            u.getUserRoles().stream()
                .map(x -> x.getRole().getRoleName().name())
                .sorted()
                .toList()
        );
    }

    private CourseResponse courseDto(Course c) {
        return CourseResponse.builder()
            .id(c.getId())
            .title(c.getTitle())
            .description(c.getDescription())
            .instructorId(c.getInstructor().getId())
            .instructorName(
                c.getInstructor().getFirstName() + " " +
                c.getInstructor().getLastName()
            )
            .published(c.getPublished())
            .createdAt(c.getCreatedAt())
            .updatedAt(c.getUpdatedAt())
            .build();
    }

    private User validateInstructor(Long instructorId) {

        if (instructorId == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Instructor is required"
            );
        }

        User instructor = users.findById(instructorId)
            .orElseThrow(() ->
                new ResourceNotFoundException("Instructor not found")
            );

        boolean hasInstructorRole = instructor.getUserRoles()
            .stream()
            .anyMatch(ur ->
                ur.getRole().getRoleName() == RoleType.INSTRUCTOR
            );

        if (!hasInstructorRole) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Selected user does not have the INSTRUCTOR role"
            );
        }

        if (!Boolean.TRUE.equals(instructor.getActive())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot assign a course to an inactive instructor"
            );
        }

        return instructor;
    }

    private String validateTitle(String title) {

        if (title == null || title.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course title is required"
            );
        }

        String cleaned = title.trim();

        if (cleaned.length() > 200) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course title cannot exceed 200 characters"
            );
        }

        return cleaned;
    }

    private void validateDescription(String description) {
        if (description != null && description.length() > 10000) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Description cannot exceed 10000 characters"
            );
        }
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUser>>> listUsers() {

        var data = users.findAll()
            .stream()
            .map(this::userDto)
            .toList();

        return ResponseEntity.ok(
            ApiResponse.<List<AdminUser>>builder()
                .success(true)
                .message("Users retrieved")
                .data(data)
                .build()
        );
    }

    @PatchMapping("/users/{id}/status")
    @Transactional
    public ResponseEntity<ApiResponse<AdminUser>> setUserStatus(
        @PathVariable Long id,
        @RequestBody Map<String, Boolean> body,
        org.springframework.security.core.Authentication authentication
    ) {
        Boolean active = body.get("active");

        if (active == null) {
            throw new IllegalArgumentException(
                "active must be true or false"
            );
        }

        User u = users.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("User not found: " + id)
            );

        if (Boolean.FALSE.equals(active) &&
            authentication.getName().equalsIgnoreCase(u.getEmail())) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You cannot deactivate your own account"
            );
        }

        u.setActive(active);
        users.save(u);

        return ResponseEntity.ok(
            ApiResponse.<AdminUser>builder()
                .success(true)
                .message(active ? "Account activated" : "Account deactivated")
                .data(userDto(users.findByEmail(u.getEmail()).orElse(u)))
                .build()
        );
    }

    @GetMapping("/instructors")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<AdminInstructor>>> listInstructors() {

        var data = users.findAll()
            .stream()
            .filter(u -> Boolean.TRUE.equals(u.getActive()))
            .filter(u -> u.getUserRoles().stream().anyMatch(
                ur -> ur.getRole().getRoleName() == RoleType.INSTRUCTOR
            ))
            .map(u -> new AdminInstructor(
                u.getId(),
                u.getFirstName(),
                u.getLastName(),
                u.getEmail()
            ))
            .toList();

        return ResponseEntity.ok(
            ApiResponse.<List<AdminInstructor>>builder()
                .success(true)
                .message("Instructors retrieved")
                .data(data)
                .build()
        );
    }

    @GetMapping("/courses")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<CourseResponse>>> listCourses() {

        var data = courses.findAll()
            .stream()
            .map(this::courseDto)
            .toList();

        return ResponseEntity.ok(
            ApiResponse.<List<CourseResponse>>builder()
                .success(true)
                .message("Courses retrieved")
                .data(data)
                .build()
        );
    }

    @PostMapping("/courses")
    @Transactional
    public ResponseEntity<ApiResponse<CourseResponse>> createCourse(
        @RequestBody AdminCourseRequest request
    ) {

        String title = validateTitle(request.title());
        validateDescription(request.description());

        User instructor = validateInstructor(request.instructorId());

        if (courses.existsByTitleIgnoreCaseAndInstructor_Id(
            title, instructor.getId()
        )) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This instructor already has a course with this title"
            );
        }

        Course course = Course.builder()
            .title(title)
            .description(
                request.description() == null ||
                request.description().isBlank()
                    ? null
                    : request.description().trim()
            )
            .instructor(instructor)
            .published(false)
            .build();

        Course saved = courses.save(course);

        return ResponseEntity.status(HttpStatus.CREATED).body(
            ApiResponse.<CourseResponse>builder()
                .success(true)
                .message("Course created successfully")
                .data(courseDto(saved))
                .build()
        );
    }

    @PutMapping("/courses/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<CourseResponse>> updateCourse(
        @PathVariable Long id,
        @RequestBody AdminCourseRequest request
    ) {

        Course course = courses.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("Course not found: " + id)
            );

        String title = validateTitle(request.title());
        validateDescription(request.description());

        User instructor = validateInstructor(request.instructorId());

        if (courses.existsByTitleIgnoreCaseAndInstructor_IdAndIdNot(
            title, instructor.getId(), id
        )) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This instructor already has a course with this title"
            );
        }

        course.setTitle(title);

        course.setDescription(
            request.description() == null ||
            request.description().isBlank()
                ? null
                : request.description().trim()
        );

        course.setInstructor(instructor);

        Course updated = courses.save(course);

        return ResponseEntity.ok(
            ApiResponse.<CourseResponse>builder()
                .success(true)
                .message("Course updated successfully")
                .data(courseDto(updated))
                .build()
        );
    }

    @PatchMapping("/courses/{id}/publication")
    @Transactional
    public ResponseEntity<ApiResponse<CourseResponse>> setPublication(
        @PathVariable Long id,
        @RequestBody Map<String, Boolean> body
    ) {

        Boolean published = body.get("published");

        if (published == null) {
            throw new IllegalArgumentException(
                "published must be true or false"
            );
        }

        Course c = courses.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("Course not found: " + id)
            );

        c.setPublished(published);
        c = courses.save(c);

        return ResponseEntity.ok(
            ApiResponse.<CourseResponse>builder()
                .success(true)
                .message(published ? "Course published" : "Course unpublished")
                .data(courseDto(c))
                .build()
        );
    }

    @DeleteMapping("/courses/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteCourse(
        @PathVariable Long id
    ) {

        if (!courses.existsById(id)) {
            throw new ResourceNotFoundException(
                "Course not found: " + id
            );
        }

        enrollments.deleteAllByCourseId(id);
        courses.deleteById(id);

        return ResponseEntity.ok(
            ApiResponse.<Void>builder()
                .success(true)
                .message("Course and its enrollments deleted")
                .data(null)
                .build()
        );
    }

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<PlatformStats>> overview() {

        long total = courses.count();
        long published = courses.countByPublishedTrue();

        var stats = new PlatformStats(
            users.count(),
            users.countByActiveTrue(),
            userRoles.countUsersWithRole(RoleType.INSTRUCTOR),
            userRoles.countUsersWithRole(RoleType.STUDENT),
            userRoles.countUsersWithRole(RoleType.ADMIN),
            total,
            published,
            total - published,
            enrollments.count()
        );

        return ResponseEntity.ok(
            ApiResponse.<PlatformStats>builder()
                .success(true)
                .message("Platform statistics retrieved")
                .data(stats)
                .build()
        );
    }
}
