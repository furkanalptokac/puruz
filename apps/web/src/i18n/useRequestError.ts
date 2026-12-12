import { useState } from 'react';
import { ApiError } from '../api/client';
import { useI18n, type MessageKey, type Messages } from './index';

function fieldMessage(field: string, code: string | undefined, messages: Messages) {
  if (field === 'token') return messages.errors.VERIFICATION_EXPIRED;
  if (code === 'NotBlank' || code === 'NotNull') return messages.requiredField;
  if (code === 'Email') return messages.invalidEmail;
  if (code === 'Size') {
    switch (field) {
      case 'email': return messages.emailLength;
      case 'password':
      case 'newPassword': return messages.passwordLength;
      case 'currentPassword': return messages.currentPasswordLength;
      case 'displayName': return messages.displayNameLength;
      case 'name': return messages.projectNameLength;
      case 'allowedOrigins': return messages.originsLength;
      case 'avatarUrl': return messages.avatarLength;
    }
  }
  return messages.invalidField;
}

export function requestError(error: unknown, fallback: MessageKey) {
  if (error instanceof ApiError) return { api: error, fallback };
  return error instanceof TypeError ? 'networkFailed' : fallback;
}

// Keep the error itself so changing language also updates an open form.
export function useRequestError(inlineFields = false) {
  const { messages } = useI18n();
  const [failure, setError] = useState<{ api: ApiError; fallback: MessageKey } | MessageKey | null>(null);
  const fieldErrors: Record<string, string> = {};
  let error: string | null = null;

  if (failure && typeof failure !== 'string') {
    const { code, fieldCodes, fieldErrors: details } = failure.api.problem;
    for (const field of Object.keys(details ?? {})) {
      fieldErrors[field] = fieldMessage(field, fieldCodes?.[field], messages);
    }
    const errors: Record<string, string> = messages.errors;
    if (details && !inlineFields && Object.keys(fieldErrors).length) {
      error = Object.values(fieldErrors)[0];
    } else if (code && Object.hasOwn(errors, code)) {
      error = errors[code];
    } else if (failure.api.status === 401) {
      error = messages.authenticationRequired;
    } else {
      error = messages[failure.fallback];
    }
  } else if (failure) {
    error = messages[failure];
  }

  return { error, fieldErrors, setError };
}
