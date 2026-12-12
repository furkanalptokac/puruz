package com.puruz.api.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Properties;

@Component
public class VerificationMail {
    private final JavaMailSenderImpl sender = new JavaMailSenderImpl();
    private final String from;
    private final String webUrl;
    private final boolean configured;

    public VerificationMail(@Value("${SMTP_HOST:}") String host, @Value("${SMTP_PORT:465}") int port,
                            @Value("${SMTP_USERNAME:}") String username, @Value("${SMTP_PASSWORD:}") String password,
                            @Value("${SMTP_FROM:}") String from, @Value("${SMTP_IMPLICIT_TLS:true}") boolean implicitTls,
                            @Value("${PUBLIC_WEB_URL:http://localhost:5173}") String webUrl) {
        this.from = from;
        this.webUrl = webUrl.replaceAll("/+$", "");
        configured = !host.isBlank() && !username.isBlank() && !password.isBlank() && !from.isBlank();
        sender.setHost(host);
        sender.setPort(port);
        sender.setUsername(username);
        sender.setPassword(password);
        sender.setDefaultEncoding("UTF-8");
        Properties props = sender.getJavaMailProperties();
        props.setProperty("mail.smtp.auth", "true");
        props.setProperty("mail.smtp.ssl.enable", Boolean.toString(implicitTls));
        props.setProperty("mail.smtp.ssl.checkserveridentity", "true");
        props.setProperty("mail.smtp.starttls.enable", Boolean.toString(!implicitTls));
        props.setProperty("mail.smtp.starttls.required", Boolean.toString(!implicitTls));
        for (String timeout : new String[]{"connectiontimeout", "timeout", "writetimeout"}) {
            props.setProperty("mail.smtp." + timeout, "5000");
        }
    }

    public void send(String email, String token) {
        if (!configured) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email verification is unavailable. Ask your administrator to configure outgoing mail.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        message.setSubject("Confirm your new Pürüz email address");
        message.setText("Confirm the email change for your Pürüz account within 30 minutes:\n\n"
                + webUrl + "/#confirm-email=" + token + "\n\nIf you did not request this change, ignore this message.");
        try {
            sender.send(message);
        } catch (MailException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The verification email could not be sent. Your account email has not changed.");
        }
    }
}
