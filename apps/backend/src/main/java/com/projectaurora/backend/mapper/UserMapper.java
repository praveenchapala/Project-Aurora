
package com.projectaurora.backend.mapper;

import java.util.Set;
import java.util.stream.Collectors;

import com.projectaurora.backend.dto.auth.UserResponse;
import com.projectaurora.backend.entity.User;
import com.projectaurora.backend.entity.UserRole;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {

        Set<String> roles = user.getUserRoles()
                .stream()
                .map(UserRole::getRole)
                .map(role -> role.getRoleName().name())
                .collect(Collectors.toSet());

        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .profileImageUrl(user.getProfileImageUrl())
                .bio(user.getBio())
                .active(user.getActive())
                .emailVerified(user.getEmailVerified())
                .roles(roles)
                .build();
    }
}
