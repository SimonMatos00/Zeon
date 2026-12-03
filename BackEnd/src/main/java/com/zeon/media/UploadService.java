package com.zeon.media;

import com.zeon.common.ApiException;
import com.zeon.config.ZeonProperties;
import com.zeon.media.MediaSniffer.DetectedType;
import com.zeon.media.MediaSniffer.MediaKind;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UploadService {

    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_VIDEO_BYTES = 50L * 1024 * 1024;
    private static final DateTimeFormatter FOLDER = DateTimeFormatter.ofPattern("yyyy/MM");

    private final Path root;
    private final String publicBaseUrl;

    public UploadService(ZeonProperties properties) {
        this.root = Paths.get(properties.uploads().dir()).toAbsolutePath().normalize();
        this.publicBaseUrl = properties.uploads().publicBaseUrl().replaceAll("/+$", "");
    }

    public UploadResponse store(MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw ApiException.validation(Map.of("file", "Envie um arquivo."));
        }

        DetectedType type = MediaSniffer.detect(readHead(file))
                .orElseThrow(() -> ApiException.unsupportedMediaType(
                        "Tipo de arquivo não aceito. Use JPG, PNG, WebP, MP4 ou WebM."));

        boolean image = type.kind() == MediaKind.IMAGE;
        long limit = image ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
        if (file.getSize() > limit) {
            throw ApiException.payloadTooLarge(image
                    ? "A imagem passa de 5 MB."
                    : "O vídeo passa de 50 MB.");
        }

        // Nome gerado pelo servidor: o nome original do cliente nunca vai para o disco.
        String relative = LocalDate.now().format(FOLDER) + "/" + UUID.randomUUID() + "." + type.extension();
        Path target = root.resolve(relative).normalize();
        Files.createDirectories(target.getParent());

        Integer width = null;
        Integer height = null;
        if (image) {
            byte[] bytes = file.getBytes();
            int[] size = ImageDimensions.of(bytes, type.contentType())
                    .orElseThrow(() -> ApiException.unsupportedMediaType("Imagem inválida."));
            Files.write(target, bytes);
            width = size[0];
            height = size[1];
        } else {
            file.transferTo(target);
        }

        return new UploadResponse(
                publicBaseUrl + "/" + relative,
                type.kind().name().toLowerCase(Locale.ROOT),
                type.contentType(),
                file.getSize(),
                width,
                height);
    }

    private static byte[] readHead(MultipartFile file) throws IOException {
        try (InputStream in = file.getInputStream()) {
            return in.readNBytes(64);
        }
    }
}
