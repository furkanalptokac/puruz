package com.puruz.api.common;

/** Names are stable API identifiers. The English details remain available to existing clients. */
public enum ErrorCode {
    EMAIL_IN_USE("An account with this email already exists"),
    INVALID_CREDENTIALS("Invalid email or password"),
    INCORRECT_PASSWORD("Current password is incorrect"),
    ACCOUNT_NOT_FOUND("Account not found"),
    USER_NOT_FOUND("User not found"),
    PROJECT_NOT_FOUND("Project not found"),
    SEARCH_TOO_LONG("Search terms must not exceed 200 characters"),
    REPORT_NOT_FOUND("Bug report not found"),
    INVALID_AVATAR("Avatar must be a PNG, JPEG, or WebP data URL"),
    VERIFICATION_EXPIRED("This verification link has expired or was already used"),
    EMAIL_UNAVAILABLE("This address cannot be used for this change"),
    EMAIL_COOLDOWN("Please wait a minute before requesting another email"),
    MISSING_PROJECT_KEY("Missing X-Puruz-Key header"),
    INVALID_PROJECT_KEY("Invalid project public key"),
    ORIGIN_FORBIDDEN("Origin is not allowed for this project"),
    INVALID_SCREENSHOT("Attach one valid PNG or JPEG image up to 2560 pixels per side"),
    SCREENSHOT_TOO_LARGE("Screenshot must not exceed 3 MiB"),
    INVALID_RECORDING("Attach one silent VP8 WebM screen recording up to 30 seconds"),
    RECORDING_TOO_LARGE("Recording must not exceed 10 MiB"),
    RECORDING_NOT_FOUND("Screen recording not found"),
    ATTACHMENT_TOO_LARGE("Upload exceeds the attachment size limit"),
    SCREENSHOT_NOT_FOUND("Screenshot not found"),
    STORAGE_UNAVAILABLE("File storage is temporarily unavailable. Please try again."),
    REPORT_TOO_LARGE("The report request must not exceed 96 KiB"),
    INGEST_LIMIT("Too many bug reports submitted. Please try again in a moment.");

    private final String detail;

    ErrorCode(String detail) {
        this.detail = detail;
    }

    public String detail() {
        return detail;
    }
}
