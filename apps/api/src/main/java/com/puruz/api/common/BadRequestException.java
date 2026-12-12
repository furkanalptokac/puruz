package com.puruz.api.common;

public class BadRequestException extends ApiException {
    public BadRequestException(ErrorCode code) {
        super(code);
    }
}
