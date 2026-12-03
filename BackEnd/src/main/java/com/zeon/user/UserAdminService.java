package com.zeon.user;

import com.zeon.common.ApiException;
import com.zeon.user.UserAdminDtos.CreateUserRequest;
import com.zeon.user.UserAdminDtos.UserRow;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Quem pode mexer em quem:
 * - Dono (só um, definido pela configuração): promove e rebaixa admins e libera ou tira de
 *   outros admins a permissão de gerenciar admins. Ninguém mexe no dono.
 * - Admin liberado pelo dono (canManageAdmins): promove usuários a admin e rebaixa admins
 *   comuns. Não mexe no dono, em outros admins liberados, nem na própria conta.
 * - Admin comum: vê a lista, cria contas de usuário e bane, desbane ou exclui usuários comuns.
 *
 * Banir ou excluir um admin segue a mesma regra de rebaixar admins.
 */
@Service
public class UserAdminService {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserAdminService(AppUserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserRow> list() {
        return users.findAllByOrderByCreatedAtAsc().stream().map(UserRow::of).toList();
    }

    /** Cria uma conta pelo painel. Criar já como admin exige poder gerenciar admins. */
    @Transactional
    public UserRow create(Long actorId, CreateUserRequest request) {
        AppUser actor = find(actorId);
        Role role = request.role() == null ? Role.USER : request.role();
        if (role == Role.ADMIN && !actor.mayManageAdmins()) {
            throw ApiException.forbidden("Só o dono do site, ou quem ele liberou, pode criar contas de admin.");
        }
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw ApiException.validation(Map.of("email", "Já existe uma conta com este e-mail."));
        }
        String name = request.name().trim().replaceAll("\\s+", " ");
        if (name.length() < 2) {
            throw ApiException.validation(Map.of("name", "Use entre 2 e 80 caracteres."));
        }
        AppUser user = users.save(new AppUser(name, email, passwordEncoder.encode(request.password()), role));
        return UserRow.of(user);
    }

    @Transactional
    public UserRow changeRole(Long actorId, Long targetId, Role role) {
        AppUser actor = find(actorId);
        AppUser target = find(targetId);
        if (!actor.mayManageAdmins()) {
            throw ApiException.forbidden("Só o dono do site, ou quem ele liberou, pode promover ou rebaixar admins.");
        }
        if (target.isOwner()) {
            throw ApiException.forbidden("O dono do site não pode ser rebaixado.");
        }
        if (actor.getId().equals(target.getId())) {
            throw ApiException.forbidden("Você não pode mudar o seu próprio papel.");
        }
        if (!actor.isOwner() && target.isCanManageAdmins()) {
            throw ApiException.forbidden("Só o dono do site pode mexer em quem também gerencia admins.");
        }
        if (role == Role.ADMIN && target.isBanned()) {
            throw ApiException.forbidden("Desbana a conta antes de torná-la admin.");
        }
        target.setRole(role);
        return UserRow.of(target);
    }

    @Transactional
    public UserRow changePermission(Long actorId, Long targetId, boolean canManageAdmins) {
        AppUser actor = find(actorId);
        AppUser target = find(targetId);
        if (!actor.isOwner()) {
            throw ApiException.forbidden("Só o dono do site pode liberar a função de promover admins.");
        }
        if (target.isOwner()) {
            throw ApiException.forbidden("O dono do site já tem todas as permissões.");
        }
        if (canManageAdmins && target.getRole() != Role.ADMIN) {
            throw ApiException.forbidden("Promova a conta a admin antes de liberar esta função.");
        }
        target.setCanManageAdmins(canManageAdmins);
        return UserRow.of(target);
    }

    /** Bane a conta: ela não entra mais e perde o papel de admin. */
    @Transactional
    public UserRow ban(Long actorId, Long targetId, String reason) {
        AppUser actor = find(actorId);
        AppUser target = find(targetId);
        checkCanModerate(actor, target, "banir");
        String cleaned = reason == null ? null : reason.trim();
        target.ban(cleaned == null || cleaned.isEmpty() ? null : cleaned);
        return UserRow.of(target);
    }

    /** Tira o banimento. A conta volta como usuário comum. */
    @Transactional
    public UserRow unban(Long actorId, Long targetId) {
        find(actorId);
        AppUser target = find(targetId);
        target.unban();
        return UserRow.of(target);
    }

    /** Exclui a conta de vez. */
    @Transactional
    public void delete(Long actorId, Long targetId) {
        AppUser actor = find(actorId);
        AppUser target = find(targetId);
        checkCanModerate(actor, target, "excluir");
        users.delete(target);
    }

    // Regra de banir/excluir: nunca o dono nem a si mesmo; admins só por quem pode rebaixá-los.
    private static void checkCanModerate(AppUser actor, AppUser target, String verb) {
        if (target.isOwner()) {
            throw ApiException.forbidden("Não é possível " + verb + " o dono do site.");
        }
        if (actor.getId().equals(target.getId())) {
            throw ApiException.forbidden("Você não pode " + verb + " a sua própria conta.");
        }
        if (target.getRole() == Role.ADMIN) {
            if (!actor.mayManageAdmins()) {
                throw ApiException.forbidden(
                        "Só o dono do site, ou quem ele liberou, pode " + verb + " uma conta de admin.");
            }
            if (!actor.isOwner() && target.isCanManageAdmins()) {
                throw ApiException.forbidden("Só o dono do site pode mexer em quem também gerencia admins.");
            }
        }
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
    }
}
