package com.puruz.api.common;

public class ResourceNotFoundException extends ApiException {

    public ResourceNotFoundException(ErrorCode code) {
        super(code);
    }
}
