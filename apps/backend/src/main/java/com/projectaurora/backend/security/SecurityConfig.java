
package com.projectaurora.backend.security;

import java.util.List;

import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Configuration
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(
            CustomUserDetailsService userDetailsService,
            JwtAuthenticationFilter jwtAuthenticationFilter) {

        this.userDetailsService = userDetailsService;
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
                // CORS configuration
                .cors(cors ->
                        cors.configurationSource(corsConfigurationSource()))

                // Disable CSRF for stateless REST APIs
                .csrf(AbstractHttpConfigurer::disable)

                // JWT-based stateless authentication
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS))

                // Authentication and authorization error handling
                .exceptionHandling(exception -> exception

                        .authenticationEntryPoint((request, response, authException) -> {
                            log.error(
                                    "AUTHENTICATION FAILURE: URI={}, reason={}",
                                    request.getRequestURI(),
                                    authException.getMessage());

                            response.sendError(
                                    HttpStatus.UNAUTHORIZED.value(),
                                    "Authentication required");
                        })

                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            log.warn(
                                    "ACCESS DENIED: URI={}, reason={}",
                                    request.getRequestURI(),
                                    accessDeniedException.getMessage());

                            response.sendError(
                                    HttpStatus.FORBIDDEN.value(),
                                    "You do not have permission to access this resource");
                        })
                )

                // Authorization rules
                .authorizeHttpRequests(authorize -> authorize

                        // Allow Spring Boot error dispatches
                        .dispatcherTypeMatchers(DispatcherType.ERROR)
                        .permitAll()

                        // Public health endpoint
                        .requestMatchers("/actuator/health")
                        .permitAll()

                        // Public authentication endpoints
                        .requestMatchers(
                                "/auth/**",
                                "/api/auth/**")
                        .permitAll()

                        // Admin management endpoints
                        .requestMatchers("/api/admin/**")
                        .hasRole("ADMIN")

                        // Role-based test endpoints
                        .requestMatchers("/api/test/student")
                        .hasRole("STUDENT")

                        .requestMatchers("/api/test/instructor")
                        .hasRole("INSTRUCTOR")

                        .requestMatchers("/api/test/admin")
                        .hasRole("ADMIN")

                        // Course creation: INSTRUCTOR only
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/courses",
                                "/api/courses/")
                        .hasRole("INSTRUCTOR")

                        // Instructor's own courses
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/courses/mine")
                        .hasRole("INSTRUCTOR")

                        // Enroll in a course: STUDENT only
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/courses/*/enroll")
                        .hasRole("STUDENT")

                        // Get authenticated student's enrollments
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/enrollments/me")
                        .hasRole("STUDENT")

                        // Check enrollment status: STUDENT only
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/courses/*/enrollment")
                        .hasRole("STUDENT")

                        // Browse courses and view course details
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/courses",
                                "/api/courses/",
                                "/api/courses/**")
                        .authenticated()

                        // Update courses: INSTRUCTOR or ADMIN
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/courses/**")
                        .hasAnyRole("INSTRUCTOR", "ADMIN")

                        // Publish courses: INSTRUCTOR or ADMIN
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/courses/*/publish")
                        .hasAnyRole("INSTRUCTOR", "ADMIN")

                        // All remaining requests require authentication
                        .anyRequest()
                        .authenticated()
                )

                // Authentication provider
                .authenticationProvider(authenticationProvider())

                // JWT filter
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * CORS configuration for React frontend.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173"));

        configuration.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"));

        configuration.setAllowedHeaders(
                List.of(
                        "Authorization",
                        "Content-Type"));

        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    /**
     * BCrypt password encoder.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * DAO authentication provider.
     */
    @Bean
    public AuthenticationProvider authenticationProvider() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder());

        return provider;
    }

    /**
     * Authentication manager.
     */
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }
}
