
package com.projectaurora.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.projectaurora.backend.entity.UserRole;
import com.projectaurora.backend.entity.UserRoleId;
import com.projectaurora.backend.enums.RoleType;

public interface UserRoleRepository extends JpaRepository<UserRole, UserRoleId> {

    long countByRole_RoleName(RoleType roleName);

    @Query("""
        select count(distinct ur.user.id)
        from UserRole ur
        where ur.role.roleName = :role
    """)
    long countUsersWithRole(@Param("role") RoleType role);
}
