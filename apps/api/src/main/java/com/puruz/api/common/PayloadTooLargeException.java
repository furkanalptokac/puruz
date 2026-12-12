package com.puruz.api.common;

public class PayloadTooLargeException extends ApiException {
    public PayloadTooLargeException(ErrorCode code) {
        super(code);
    }
}
