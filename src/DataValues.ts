import { CheckValue } from "./CheckValue";

/**
 * Country calling codes accepted by {@link Phone.toWaCanonical} as an already
 * complete E.164 number (pass-through). `54` is intentionally absent: anything
 * that reads as Argentine goes through the local path first, which also settles
 * area-code/country-code collisions (Córdoba `351` vs Portugal `+351`) in
 * favour of the Argentine reading. Unlisted countries yield `null` —
 * conservative: reject rather than guess a destination.
 */
const FOREIGN_COUNTRY_CODES = new Set<string>([
  // Americas
  "1", "51", "52", "53", "55", "56", "57", "58",
  "501", "502", "503", "504", "505", "506", "507", "509",
  "591", "592", "593", "594", "595", "596", "597", "598", "599",
  // Europe
  "30", "31", "32", "33", "34", "36", "39", "40", "41", "43", "44", "45", "46", "47", "48", "49",
  "350", "351", "352", "353", "354", "355", "356", "357", "358", "359",
  "370", "371", "372", "373", "374", "375", "376", "377", "378",
  "380", "381", "382", "383", "385", "386", "387", "389",
  "420", "421", "423", "7",
  // Middle East / Asia / Oceania / Africa (majors)
  "20", "27", "60", "61", "62", "63", "64", "65", "66",
  "81", "82", "84", "86", "90", "91", "92", "93", "94", "95", "98",
  "212", "213", "216", "218", "234", "254",
  "852", "853", "855", "856", "880", "886",
  "960", "961", "962", "963", "964", "965", "966", "968",
  "971", "972", "973", "974", "975", "976", "977",
  "992", "993", "994", "995", "996", "998",
]);

const hasForeignCountryCode = (digits: string): boolean => {
  return [3, 2, 1].some((len) => FOREIGN_COUNTRY_CODES.has(digits.slice(0, len)));
};

/**
 * Every Argentine area code belongs to the `11`, `2xx`/`2xxx` or `3xx`/`3xxx`
 * families — none starts with 4-9, and `15` is a mobile prefix, never an area
 * code. That makes the leading digits the cheap discriminator that stops the
 * Argentine rules (the `54`/`9`/`0` strips and the embedded-`15` collapse) from
 * firing on a foreign E.164 number: `+52 81 5123 4567` (Monterrey) used to
 * collapse to `5281234567`, and `+90 151…` (Turkey) lost its `9`/`0` and read
 * as `1512345678`. Collisions among 1/2/3-leading country codes (Portugal
 * `351` vs Córdoba `351`) stay resolved Argentina-first, as documented above.
 */
const AR_LOCAL_START = /^(?:11|[23])/;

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
export class Phone {
  /** True when the value is exactly 10 digits (the local canonical form). */
  static isValid = (phone?: string): boolean => {
    return !CheckValue.isUndefined(phone) && /^[0-9]{10}$/.test(phone!);
  };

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
  static normalize = (phone?: string | null): string => {
    const digits = (phone ?? "").replace(/\D/g, "");
    const stripped = digits.replace(/^54/, "").replace(/^9/, "").replace(/^0/, "");
    if (Phone.isValid(stripped) && AR_LOCAL_START.test(stripped)) return stripped;
    if (stripped.length === 12 && AR_LOCAL_START.test(stripped)) {
      for (const areaLen of [2, 3, 4]) {
        if (stripped.startsWith("15", areaLen)) {
          return stripped.slice(0, areaLen) + stripped.slice(areaLen + 2);
        }
      }
    }
    // Sin lectura argentina: un E.164 extranjero completo se devuelve intacto — los
    // strips de arriba son reglas del plan numérico AR y acá solo destruirían el dato.
    if (digits.length >= 11 && digits.length <= 15 && hasForeignCountryCode(digits)) return digits;
    return stripped;
  };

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
  static toWaCanonical = (phone?: string | null): string | null => {
    const local = Phone.normalize(phone);
    if (Phone.isValid(local)) return `54${local}`;
    const digits = (phone ?? "").replace(/\D/g, "");
    if (digits.length >= 11 && digits.length <= 15 && hasForeignCountryCode(digits)) return digits;
    return null;
  };
}

/** Email address validation. */
export class EMail {
  /** True when the value looks like a valid email address. */
  static isValid = (mail?: string): boolean => {
    return !CheckValue.isUndefined(mail) && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(mail!);
  };
}

/** Biological sex, restricted to the platform's accepted values. */
export class Sex {
  /** Accepted values: Male, Female, Other. */
  static values = ["M", "F", "O"] as const;

  /** True when the value is one of {@link Sex.values}. */
  static isValid = (sex?: string): boolean => {
    return !CheckValue.isUndefined(sex) && (Sex.values as readonly string[]).includes(sex!);
  };
}

/** URL inspection helpers. */
export class URL {
  /** True when the URL points at localhost / loopback. */
  static isLocalHost = (url?: string): boolean => {
    if (CheckValue.isUndefined(url)) return false;
    return url!.includes("localhost") || url!.includes("127.0.0.1");
  };

  /** True when the string parses as an http/https URL. */
  static check = (url: string): boolean => {
    try {
      const parsedUrl = new globalThis.URL(url);
      return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
    } catch (error) {
      return false;
    }
  };

  /** True when the URL is an S3 (`s3.amazonaws.com`) URL. */
  static isAWS = (url: string): boolean => {
    const awsRegex = /^(https?:\/\/)?([a-z0-9-]+\.)?s3\.amazonaws\.com/;
    return awsRegex.test(url);
  };

  /** Path portion of the URL without the leading slash, or `""` if unparseable. */
  static getPath = (url: string): string => {
    try {
      const parsedUrl = new globalThis.URL(url);
      return parsedUrl.pathname.startsWith("/") ? parsedUrl.pathname.substring(1) : parsedUrl.pathname;
    } catch (error) {
      return "";
    }
  };
}

/** Argentine DNI (national ID) validation. */
export class DNI {
  /** 7 or 8 digits. */
  static readonly DNI_REGEX = /^\d{7,8}$/;

  /** True when the value is a valid DNI. */
  static isValid = (dni?: string): boolean => {
    return !CheckValue.isUndefined(dni) && DNI.DNI_REGEX.test(dni!);
  };
}

/** Numeric coercion helpers. */
// eslint-disable-next-line @typescript-eslint/no-redeclare
export class Number {
  /** Most frequent value in the array (first-seen wins on ties). */
  static calculateMode(numbers: number[]): number {
    const frequency: Record<number, number> = {};
    let maxFreq = 0;
    let mode = numbers[0];

    numbers.forEach((num) => {
      frequency[num] = (frequency[num] || 0) + 1;
      if (frequency[num] > maxFreq) {
        maxFreq = frequency[num];
        mode = num;
      }
    });

    return mode;
  }

  /**
   * Coerce an unknown value to a number: numbers pass through (except `NaN`),
   * booleans map to 1/0, numeric strings are parsed. Returns `undefined` when
   * the value cannot be coerced.
   */
  static toNumber(value: unknown): number | undefined {
    if (CheckValue.isUndefined(value)) {
      return undefined;
    }

    if (CheckValue.isNumber(value)) {
      return isNaN(value as number) ? undefined : (value as number);
    }

    if (CheckValue.isBoolean(value)) {
      return value ? 1 : 0;
    }

    if (CheckValue.isString(value)) {
      const trimmed = (value as string).trim();
      if (CheckValue.isEmptyString(trimmed)) {
        return undefined;
      }
      const parsed = parseFloat(trimmed);
      return isNaN(parsed) ? undefined : parsed;
    }

    return undefined;
  }
}

/** String helpers that tolerate undefined input. */
export class Text {
  /** Uppercase, or `""` when the input is undefined/null. */
  static toUpperCase = (phrase: string): string => {
    if (CheckValue.isUndefined(phrase)) return "";
    return phrase.toUpperCase();
  };

  /** Lowercase, or `""` when the input is undefined/null. */
  static toLowerCase = (phrase: string): string => {
    if (CheckValue.isUndefined(phrase)) return "";
    return phrase.toLowerCase();
  };

  /** Strip a run of a leading character from the start of the string. */
  static removeLeadingCharacter = (chars: string, symbol: string): string => {
    const charsArr: string[] = chars.split("");
    let slicer = 0;
    for (let i = 0; i < charsArr.length; i++) {
      if (charsArr[i] != symbol) {
        break;
      }
      slicer++;
    }
    return chars.slice(slicer);
  };
}

/** File extensions produced by {@link Base64.detectImageExtension}. */
export type FileFormatT = ".pdf" | ".jpg" | ".jpeg" | ".png" | ".svg" | ".svg+xml" | ".docx" | "*";

/** Base64 / data-URL helpers. */
export class Base64 {
  private static readonly BASE64_REGEX = /^(?:[A-Za-z0-9+/]{4})*?(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  /** True when the value is valid base64 (bare or `data:` URL payload). */
  static isValid = (data: string): boolean => {
    if (data.startsWith("data:")) {
      const base64Part = data.split(",")[1];
      return Base64.BASE64_REGEX.test(base64Part);
    }
    return Base64.BASE64_REGEX.test(data);
  };

  /** Extract the image extension from a `data:image/...;base64` URL. */
  static detectImageExtension = (data: string): FileFormatT => {
    const extension = data.substring("data:image/".length, data.indexOf(";base64"));
    return ("." + extension) as FileFormatT;
  };
}
