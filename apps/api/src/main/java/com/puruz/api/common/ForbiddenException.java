package com.puruz.api.common;

public class ForbiddenException extends ApiException {

    public ForbiddenException(ErrorCode code) {
        super(code);
    }
}
