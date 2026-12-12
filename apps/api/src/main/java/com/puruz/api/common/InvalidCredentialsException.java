package com.puruz.api.common;

public class InvalidCredentialsException extends ApiException {

    public InvalidCredentialsException(ErrorCode code) {
        super(code);
    }
}
