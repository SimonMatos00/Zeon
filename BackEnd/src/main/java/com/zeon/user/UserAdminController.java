package com.zeon.user;

import com.zeon.user.UserAdminDtos.BanRequest;
import com.zeon.user.UserAdminDtos.CreateUserRequest;
import com.zeon.user.UserAdminDtos.PermissionRequest;
import com.zeon.user.UserAdminDtos.RoleRequest;
import com.zeon.user.UserAdminDtos.UserRow;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Endereços em /api/admin/…: o SecurityConfig já exige ADMIN; as regras finas ficam no serviço. */
@RestController
public class UserAdminController {

    private final UserAdminService service;

    public UserAdminController(UserAdminService service) {
        this.service = service;
    }

    @GetMapping("/api/admin/users")
    public List<UserRow> list() {
        return service.list();
    }

    @PostMapping("/api/admin/users")
    public ResponseEntity<UserRow> create(@AuthenticationPrincipal Long actorId,
                                          @Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(actorId, request));
    }

    @PutMapping("/api/admin/users/{id}/role")
    public UserRow changeRole(@AuthenticationPrincipal Long actorId, @PathVariable("id") Long id,
                              @Valid @RequestBody RoleRequest request) {
        return service.changeRole(actorId, id, request.role());
    }

    @PutMapping("/api/admin/users/{id}/permissions")
    public UserRow changePermission(@AuthenticationPrincipal Long actorId, @PathVariable("id") Long id,
                                    @Valid @RequestBody PermissionRequest request) {
        return service.changePermission(actorId, id, request.canManageAdmins());
    }

    /** Bane a conta. Corpo opcional: { reason }. */
    @PutMapping("/api/admin/users/{id}/ban")
    public UserRow ban(@AuthenticationPrincipal Long actorId, @PathVariable("id") Long id,
                       @Valid @RequestBody(required = false) BanRequest request) {
        return service.ban(actorId, id, request == null ? null : request.reason());
    }

    /** Tira o banimento. */
    @DeleteMapping("/api/admin/users/{id}/ban")
    public UserRow unban(@AuthenticationPrincipal Long actorId, @PathVariable("id") Long id) {
        return service.unban(actorId, id);
    }

    /** Exclui a conta de vez. Responde 204. */
    @DeleteMapping("/api/admin/users/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Long actorId, @PathVariable("id") Long id) {
        service.delete(actorId, id);
        return ResponseEntity.noContent().build();
    }
}
