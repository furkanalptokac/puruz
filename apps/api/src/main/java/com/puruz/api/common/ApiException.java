package com.puruz.api.common;

public abstract class ApiException extends RuntimeException {
    private final ErrorCode code;

    protected ApiException(ErrorCode code) {
        super(code.detail());
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
