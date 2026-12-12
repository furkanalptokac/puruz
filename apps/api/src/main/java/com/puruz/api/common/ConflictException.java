package com.puruz.api.common;

public class ConflictException extends ApiException {

    public ConflictException(ErrorCode code) {
        super(code);
    }
}
