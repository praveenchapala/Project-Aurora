# Project Aurora Admin API

All endpoints below require a valid JWT with `ROLE_ADMIN`.

- `GET /api/admin/overview` — platform totals: users, active users, roles, courses, publication status and enrollments.
- `GET /api/admin/users` — all accounts with assigned roles.
- `PATCH /api/admin/users/{id}/status` — JSON body: `{"active": true}` or `{"active": false}`.
- `GET /api/admin/courses` — all courses, including unpublished courses.
- `PATCH /api/admin/courses/{id}/publication` — JSON body: `{"published": true}` or `{"published": false}`.
- `DELETE /api/admin/courses/{id}` — deletes the course and its enrollment records.

The React admin workspace is available at `/admin`, `/admin/users`, and `/admin/courses`.
