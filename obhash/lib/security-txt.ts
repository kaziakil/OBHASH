/**
 * The day security.txt stops being valid. A fixed date on purpose: a person moves it forward after checking that the
 * contact form still works and /security is still true. Keep it under one year ahead. Run: npm run check:security-txt
 */
export const EXPIRES = "2027-11-30T00:00:00Z";

/** The text of /.well-known/security.txt (RFC 9116) for a site origin such as https://example.com */
export const securityTxt = (origin: string) => `Contact: ${origin}/contact?topic=security
Expires: ${EXPIRES}
Preferred-Languages: en
Canonical: ${origin}/.well-known/security.txt
Policy: ${origin}/security
`;
