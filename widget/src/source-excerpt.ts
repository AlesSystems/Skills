const sensitivePatterns = [
  /\b[a-z][a-z\d+.-]*:\/\/|\b(?:www\.|mailto:)|(?:^|[\s"'\x60(=,])\/\/[\w.-]+\.[a-z]{2,}/im,
  /(?:^|[\s"'\x60(=,])(?:[a-z]:[\\/]|\\\\|(?:\.{1,2}|~)?\/)(?:[\w.%~@-]+[\\/]|[\w.%~@-]+\.[\w-]+)/im,
  /^\s*(?:[A-Z]+\s+\S+\s+HTTP\/\d|HTTP\/\d|[a-z][\w-]*-[\w-]+\s*:|(?:host|referer|origin|accept|location)\s*:\s+\S)/im,
  /\b(?:set[-_]?cookie|cookie|authorization|proxy[-_]?authorization|form[-_]?data|multipart\/|x-www-form-urlencoded)\b/i,
  /\b(?:bearer\s+\S+|basic\s+[a-z\d+/]{8,}|(?:password|passwd|secret|api[-_]?key|(?:api|access|auth|refresh)[-_]?token|credentials?|session[-_]?id)\b["']?\s*[:=])/i,
  /\b(?:PRIVATE|CONFIDENTIAL|DO[ _-]?NOT[ _-]?SHARE)(?=\b|_)/i,
  /(?:^|[\s"'\x60?])[\w.-]+=[^&\s]+(?:&[\w.-]+=[^&\s]+)+/m,
]

export const containsSensitiveExcerpt = (text: string) => sensitivePatterns.some(pattern => pattern.test(text))
