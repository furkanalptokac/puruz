package com.puruz.api.report;

import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.PayloadTooLargeException;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.RequestBodyAdviceAdapter;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Type;

@ControllerAdvice(assignableTypes = IngestController.class)
public class IngestBodyLimit extends RequestBodyAdviceAdapter {
    private static final int MAX_BYTES = 96 * 1024;

    @Override
    public boolean supports(MethodParameter parameter, Type type, Class<? extends HttpMessageConverter<?>> converter) {
        return type == BugReportDtos.IngestReportRequest.class;
    }

    @Override
    public HttpInputMessage beforeBodyRead(HttpInputMessage request, MethodParameter parameter, Type type,
                                           Class<? extends HttpMessageConverter<?>> converter) throws IOException {
        // Bound chunked requests too, before Jackson allocates collections for untrusted input.
        byte[] bytes = request.getBody().readNBytes(MAX_BYTES + 1);
        if (bytes.length > MAX_BYTES) throw new PayloadTooLargeException(ErrorCode.REPORT_TOO_LARGE);
        return new HttpInputMessage() {
            private final InputStream body = new ByteArrayInputStream(bytes);
            public InputStream getBody() { return body; }
            public HttpHeaders getHeaders() { return request.getHeaders(); }
        };
    }
}
