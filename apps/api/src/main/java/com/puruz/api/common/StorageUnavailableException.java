package com.puruz.api.common;

public class StorageUnavailableException extends ApiException {
    public StorageUnavailableException() {
        super(ErrorCode.STORAGE_UNAVAILABLE);
    }

    public StorageUnavailableException(Throwable cause) {
        this();
        initCause(cause);
    }
}
