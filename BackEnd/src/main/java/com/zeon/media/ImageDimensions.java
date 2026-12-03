package com.zeon.media;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Optional;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

/** Largura e altura de JPG, PNG e WebP sem decodificar a imagem inteira. */
public final class ImageDimensions {

    private ImageDimensions() {}

    /** Devolve {largura, altura} ou vazio se não conseguir ler. */
    public static Optional<int[]> of(byte[] data, String contentType) {
        if ("image/webp".equals(contentType)) {
            return webp(data);
        }
        return imageIo(data);
    }

    private static Optional<int[]> imageIo(byte[] data) {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(data))) {
            if (in == null) {
                return Optional.empty();
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                return Optional.empty();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in);
                return Optional.of(new int[] {reader.getWidth(0), reader.getHeight(0)});
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            return Optional.empty();
        }
    }

    /** O ImageIO não lê WebP, então lemos o cabeçalho RIFF/VP8 na mão. */
    private static Optional<int[]> webp(byte[] d) {
        if (d.length < 30) {
            return Optional.empty();
        }
        String chunk = new String(d, 12, 4, java.nio.charset.StandardCharsets.ISO_8859_1);
        return switch (chunk) {
            case "VP8 " -> Optional.of(new int[] {le16(d, 26) & 0x3fff, le16(d, 28) & 0x3fff});
            case "VP8L" -> {
                int bits = le32(d, 21);
                yield Optional.of(new int[] {(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1});
            }
            case "VP8X" -> Optional.of(new int[] {le24(d, 24) + 1, le24(d, 27) + 1});
            default -> Optional.empty();
        };
    }

    private static int le16(byte[] d, int off) {
        return (d[off] & 0xff) | ((d[off + 1] & 0xff) << 8);
    }

    private static int le24(byte[] d, int off) {
        return le16(d, off) | ((d[off + 2] & 0xff) << 16);
    }

    private static int le32(byte[] d, int off) {
        return le24(d, off) | ((d[off + 3] & 0xff) << 24);
    }
}
