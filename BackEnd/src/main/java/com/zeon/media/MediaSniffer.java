package com.zeon.media;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.Set;

/**
 * Descobre o tipo real do arquivo pelos primeiros bytes (assinatura), e não
 * pelo Content-Type que o navegador envia.
 */
public final class MediaSniffer {

    public enum MediaKind { IMAGE, VIDEO }

    public record DetectedType(MediaKind kind, String contentType, String extension) {}

    private static final Set<String> MP4_BRANDS = Set.of("isom", "iso2", "iso5", "iso6", "mp41", "mp42", "M4V ");

    private MediaSniffer() {}

    /** Recebe pelo menos os primeiros 64 bytes do arquivo. */
    public static Optional<DetectedType> detect(byte[] head) {
        if (startsWith(head, 0xFF, 0xD8, 0xFF)) {
            return Optional.of(new DetectedType(MediaKind.IMAGE, "image/jpeg", "jpg"));
        }
        if (startsWith(head, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return Optional.of(new DetectedType(MediaKind.IMAGE, "image/png", "png"));
        }
        if (head.length >= 12 && ascii(head, 0, 4).equals("RIFF") && ascii(head, 8, 4).equals("WEBP")) {
            return Optional.of(new DetectedType(MediaKind.IMAGE, "image/webp", "webp"));
        }
        if (head.length >= 12 && ascii(head, 4, 4).equals("ftyp") && MP4_BRANDS.contains(ascii(head, 8, 4))) {
            return Optional.of(new DetectedType(MediaKind.VIDEO, "video/mp4", "mp4"));
        }
        if (startsWith(head, 0x1A, 0x45, 0xDF, 0xA3) && ascii(head, 0, head.length).contains("webm")) {
            return Optional.of(new DetectedType(MediaKind.VIDEO, "video/webm", "webm"));
        }
        return Optional.empty();
    }

    private static boolean startsWith(byte[] data, int... signature) {
        if (data.length < signature.length) {
            return false;
        }
        for (int i = 0; i < signature.length; i++) {
            if ((data[i] & 0xFF) != signature[i]) {
                return false;
            }
        }
        return true;
    }

    private static String ascii(byte[] data, int offset, int length) {
        return new String(data, offset, length, StandardCharsets.ISO_8859_1);
    }
}
