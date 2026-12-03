package com.zeon.config;

import com.zeon.content.SiteContent;
import com.zeon.content.SiteContentRepository;
import com.zeon.user.AppUser;
import com.zeon.user.AppUserRepository;
import com.zeon.user.Role;
import java.util.Locale;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.util.StringUtils.hasText;

/**
 * Na subida: garante a linha única de conteúdo do site e define o DONO do site, a conta
 * indicada em zeon.bootstrap-admin (ZEON_ADMIN_EMAIL). Se a conta já existe, basta o e-mail:
 * ela vira ADMIN e dona. Se não existe, é criada com ZEON_ADMIN_PASSWORD.
 * Só existe um dono: se o e-mail mudar, o dono anterior perde a marca (mas continua admin).
 */
@Component
public class DataInitializer implements ApplicationRunner {

    private final SiteContentRepository contentRepository;
    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final ZeonProperties properties;

    public DataInitializer(SiteContentRepository contentRepository,
                           AppUserRepository users,
                           PasswordEncoder passwordEncoder,
                           ZeonProperties properties) {
        this.contentRepository = contentRepository;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!contentRepository.existsById(SiteContent.SINGLETON_ID)) {
            contentRepository.save(new SiteContent());
        }

        ZeonProperties.BootstrapAdmin admin = properties.bootstrapAdmin();
        if (admin == null || !hasText(admin.email())) {
            return;
        }
        String email = admin.email().trim().toLowerCase(Locale.ROOT);
        AppUser owner = users.findByEmail(email).orElseGet(() -> {
            if (!hasText(admin.password())) return null; // a conta não existe e não há senha para criar
            return users.save(new AppUser("Administrador", email,
                    passwordEncoder.encode(admin.password()), Role.ADMIN));
        });
        if (owner == null) {
            return;
        }
        for (AppUser other : users.findByOwnerTrue()) {
            if (!other.getId().equals(owner.getId())) other.setOwner(false);
        }
        owner.unban(); // o dono nunca fica trancado para fora
        owner.setRole(Role.ADMIN);
        owner.setOwner(true);
    }
}
