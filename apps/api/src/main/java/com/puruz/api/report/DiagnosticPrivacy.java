package com.puruz.api.report;

import java.net.URI;
import java.util.regex.Pattern;

final class DiagnosticPrivacy {
    private static final Pattern SENSITIVE = Pattern.compile(
            "(?i)pass(?:word|wd|phrase)|secret|token|api[-_ ]?key|authorization|bearer|basic\\s|cookie|session|credential|jwt|private[-_ ]?key|pk_|sk_|@");
    private static final Pattern PRIVATE_ROUTE = Pattern.compile(
            "(?i)reset(?:-password)?|verify|confirm|invite|auth|activate|magic-link|users?|accounts?|profiles?");
    private static final Pattern OPAQUE = Pattern.compile("(?i)[a-f0-9]{16,}|[a-z0-9_-]{24,}|\\d{6,}");
    private static final Pattern LINK = Pattern.compile("(?i)(?:[a-z][a-z0-9+.-]*://|/|[?#])\\S*");
    private static final String REDACTED = "[redacted]";

    private DiagnosticPrivacy() {}

    static String message(String raw) {
        if (SENSITIVE.matcher(raw).find() || raw.matches("(?s).*[{}=\\p{Cs}].*")) return REDACTED;
        String line = raw.lines().findFirst().orElse("").replaceAll("\\p{Cc}", " ").strip();
        line = LINK.matcher(line).replaceAll("[url]");
        return line.isBlank() ? REDACTED : limit(OPAQUE.matcher(line).replaceAll(REDACTED), 240);
    }

    static String userAgent(String value) {
        if (value == null || value.contains("://") || SENSITIVE.matcher(value).find()) return null;
        return value.replaceAll("\\p{Cc}", " ").split("[?#]", 2)[0];
    }

    static String pageUrl(String value) {
        if (value == null) return null;
        try {
            URI url = URI.create(value);
            if (url.getHost() == null || !("https".equalsIgnoreCase(url.getScheme()) || "http".equalsIgnoreCase(url.getScheme()))) {
                return null;
            }
            String origin = url.getScheme() + "://" + url.getHost() + (url.getPort() < 0 ? "" : ":" + url.getPort());
            return limit(origin + path(url.getRawPath(), 2048), 2048);
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    static String path(String raw, int max) {
        String[] parts = raw.split("[?#]", 2)[0].split("/", -1);
        boolean hideNext = false;
        for (int i = 0; i < parts.length; i++) {
            String part = parts[i];
            if (part.isEmpty()) continue;
            boolean sensitive = SENSITIVE.matcher(part).find();
            if (hideNext || sensitive || !part.matches("[a-zA-Z0-9._~-]+") || OPAQUE.matcher(part).find()) {
                parts[i] = "_";
            }
            hideNext = sensitive || PRIVATE_ROUTE.matcher(part).matches();
        }
        return limit(String.join("/", parts), max);
    }

    private static String limit(String value, int max) {
        if (value.length() <= max) return value;
        return value.substring(0, Character.isHighSurrogate(value.charAt(max - 1)) ? max - 1 : max);
    }
}
