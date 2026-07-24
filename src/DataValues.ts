import { CheckValue } from "./CheckValue";

/**
 * Argentine patient phone numbers.
 *
 * Two keyspaces coexist in the platform and this class exposes both:
 * - **local canonical** (`normalize`) — 10 digits, no country code, no mobile
 *   `9`, no leading `0`. This is the patient keyspace used by the API.
 * - **WhatsApp canonical** (`toWaCanonical`) — `54` + 10 digits, matching what
 *   Kapso puts in `conversation.phone_number` and what OCA stores for inbound
 *   messages.
 */
export class Phone {
  /** True when the value is exactly 10 digits (the local canonical form). */
  static isValid = (phone?: string): boolean => {
    return !CheckValue.isUndefined(phone) && /^[0-9]{10}$/.test(phone!);
  };

  /**
   * Local canonical form: digits only, without country code (`54`), the mobile
   * `9`, or a leading `0` → 10 digits.
   */
  static normalize = (phone?: string | null): string => {
    return (phone ?? "").replace(/\D/g, "").replace(/^54/, "").replace(/^9/, "").replace(/^0/, "");
  };

  /**
   * WhatsApp canonical form: `54` + 10 local digits (no mobile `9`), matching
   * the inbound conversation keyspace. Collapses `+549…`, `549…`, `54…`, `0…`
   * and the bare 10-digit local number. Returns `null` when the input does not
   * normalize to 10 local digits (invalid number).
   */
  static toWaCanonical = (phone?: string | null): string | null => {
    const local = Phone.normalize(phone);
    return Phone.isValid(local) ? `54${local}` : null;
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
