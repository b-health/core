/**
 * Patient phone numbers.
 *
 * Two keyspaces coexist in the platform and this class exposes both:
 * - **local canonical** (`normalize`) — 10 digits, no country code, no mobile
 *   `9`, no leading `0`. This is the patient keyspace used by the API, and it
 *   is Argentina-only by definition.
 * - **WhatsApp canonical** (`toWaCanonical`) — E.164 digits without `+`,
 *   matching what Kapso puts in `conversation.phone_number` and what OCA
 *   stores for inbound messages: `54` + 10 digits for Argentine numbers,
 *   the number untouched for foreign ones.
 */
export declare class Phone {
    /** True when the value is exactly 10 digits (the local canonical form). */
    static isValid: (phone?: string) => boolean;
    /**
     * Local canonical form: digits only, without country code (`54`), the mobile
     * `9`, or a leading `0` → 10 digits. Also collapses the embedded mobile `15`
     * after a 2-4 digit area code (`0351 15 456-7890`, as typed into a HIS) when
     * — and only when — dropping it leaves exactly 10 digits.
     *
     * Both rules require an Argentine reading (see {@link AR_LOCAL_START}); a
     * foreign E.164 number is returned untouched rather than mangled into a
     * look-alike local number.
     */
    static normalize: (phone?: string | null) => string;
    /**
     * WhatsApp canonical form (E.164 digits, no `+`).
     *
     * Argentine numbers collapse to `54` + 10 local digits — accepts `+549…`,
     * `549…`, `54…`, `0…`, the embedded `15`, and the bare 10-digit local number.
     * Numbers already carrying a known foreign country code (11-15 digits, the
     * shape WhatsApp always delivers) pass through untouched. Returns `null`
     * when neither reading applies.
     *
     * Ambiguity is resolved Argentina-first: a bare 10-digit number is read as
     * local AR, never as a short foreign E.164.
     */
    static toWaCanonical: (phone?: string | null) => string | null;
}
/** Email address validation. */
export declare class EMail {
    /** True when the value looks like a valid email address. */
    static isValid: (mail?: string) => boolean;
}
/** Biological sex, restricted to the platform's accepted values. */
export declare class Sex {
    /** Accepted values: Male, Female, Other. */
    static values: readonly ["M", "F", "O"];
    /** True when the value is one of {@link Sex.values}. */
    static isValid: (sex?: string) => boolean;
}
/** URL inspection helpers. */
export declare class URL {
    /** True when the URL points at localhost / loopback. */
    static isLocalHost: (url?: string) => boolean;
    /** True when the string parses as an http/https URL. */
    static check: (url: string) => boolean;
    /** True when the URL is an S3 (`s3.amazonaws.com`) URL. */
    static isAWS: (url: string) => boolean;
    /** Path portion of the URL without the leading slash, or `""` if unparseable. */
    static getPath: (url: string) => string;
}
/** Argentine DNI (national ID) validation. */
export declare class DNI {
    /** 7 or 8 digits. */
    static readonly DNI_REGEX: RegExp;
    /** True when the value is a valid DNI. */
    static isValid: (dni?: string) => boolean;
}
/** Numeric coercion helpers. */
export declare class Number {
    /** Most frequent value in the array (first-seen wins on ties). */
    static calculateMode(numbers: number[]): number;
    /**
     * Coerce an unknown value to a number: numbers pass through (except `NaN`),
     * booleans map to 1/0, numeric strings are parsed. Returns `undefined` when
     * the value cannot be coerced.
     */
    static toNumber(value: unknown): number | undefined;
}
/** String helpers that tolerate undefined input. */
export declare class Text {
    /** Uppercase, or `""` when the input is undefined/null. */
    static toUpperCase: (phrase: string) => string;
    /** Lowercase, or `""` when the input is undefined/null. */
    static toLowerCase: (phrase: string) => string;
    /** Strip a run of a leading character from the start of the string. */
    static removeLeadingCharacter: (chars: string, symbol: string) => string;
}
/** File extensions produced by {@link Base64.detectImageExtension}. */
export type FileFormatT = ".pdf" | ".jpg" | ".jpeg" | ".png" | ".svg" | ".svg+xml" | ".docx" | "*";
/** Base64 / data-URL helpers. */
export declare class Base64 {
    private static readonly BASE64_REGEX;
    /** True when the value is valid base64 (bare or `data:` URL payload). */
    static isValid: (data: string) => boolean;
    /** Extract the image extension from a `data:image/...;base64` URL. */
    static detectImageExtension: (data: string) => FileFormatT;
}
