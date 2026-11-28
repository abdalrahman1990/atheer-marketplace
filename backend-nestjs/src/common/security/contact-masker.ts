const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(\+?\d[\d\s\-().]{6,}\d)/g;
const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
const HANDLE_REGEX = /(^|\s)@[a-zA-Z0-9._]{2,}/g;

export function maskContactDetails(
  text: string,
  isBookingPaid: boolean,
): { sanitizedBody: string; containsMaskedContact: boolean } {
  if (isBookingPaid) {
    return { sanitizedBody: text, containsMaskedContact: false };
  }

  let masked = false;
  const replaceWithMask = (input: string, regex: RegExp, label: string) =>
    input.replace(regex, (match) => {
      masked = true;
      return match.startsWith(' ') ? ` ${label}` : label;
    });

  let sanitized = text;
  sanitized = replaceWithMask(sanitized, EMAIL_REGEX, '[بريد محجوب قبل الدفع]');
  sanitized = replaceWithMask(sanitized, URL_REGEX, '[رابط محجوب قبل الدفع]');
  sanitized = replaceWithMask(sanitized, PHONE_REGEX, '[رقم محجوب قبل الدفع]');
  sanitized = replaceWithMask(sanitized, HANDLE_REGEX, '[حساب محجوب قبل الدفع]');

  return {
    sanitizedBody: sanitized,
    containsMaskedContact: masked,
  };
}
