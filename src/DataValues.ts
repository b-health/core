import { parsePhoneNumberFromString } from "libphonenumber-js";
import { CheckValue } from "./CheckValue";

/** An Argentine number, carrying its 10-digit local form, or a complete foreign E.164. */
type PhoneReading = { kind: "AR"; local: string } | { kind: "FOREIGN"; digits: string };

/**
 * Structural invariant of the local keyspace that libphonenumber's AR metadata does not
 * enforce on its own: exactly 10 digits, opening with the `11`, `2x` or `3x` area families
 * (none start with 4-9). Without it the library blesses readings like `82215326678`
 * (11 digits) or `8657520140` (area `865`), and a Korean or Chinese number ends up sent
 * as Argentine — 2 real cases in the client databases.
 */
const isArLocal = (local: string): boolean => /^(?:11\d{8}|[23]\d{9})$/.test(local);

/**
 * Candidates for a HIS-typed Argentine number carrying the mobile `15` after the area
 * code. libphonenumber's AR metadata resolves this only for some area lengths, so the
 * collapse is done here and each candidate is then handed back to libphonenumber for
 * validation — the area code itself is never guessed.
 *
 * Measured on the 361k patient phones in production: 104 numbers (73 of them fucdim,
 * area 353 = Villa María) only read correctly through this path.
 */
const embedded15Candidates = (digits: string): string[] => {
  const stripped = digits.replace(/^54/, "").replace(/^9/, "").replace(/^0/, "");
  if (stripped.length !== 12) return [];
  const candidates: string[] = [];
  for (const areaLen of [2, 3, 4]) {
    if (stripped.startsWith("15", areaLen)) candidates.push(stripped.slice(0, areaLen) + stripped.slice(areaLen + 2));
  }
  return candidates;
};

/**
 * Single parsing entry point, backed by libphonenumber (the numbering-plan metadata
 * Google maintains and WhatsApp itself uses).
 *
 * WhatsApp delivers E.164 **without** the `+`, so a bare digit string is ambiguous and
 * the order matters: Argentina is tried **first**, with `AR` as the default region, which
 * is what a HIS types (`0351 15 456-7890`, embedded mobile `15` included). Reading
 * international first would hand Mendoza (`261…`) to Madagascar and Tucumán (`381…`) to
 * Serbia, whose country codes collide with those area codes.
 *
 * Only once no Argentine reading holds does the value get read as a foreign E.164 — and
 * there libphonenumber settles what a prefix table could only guess at: `+39 331 512 3456`
 * is a real Italian mobile and no Argentine number at all, so it is left untouched.
 */
const read = (phone?: string | null): PhoneReading | null => {
  const raw = String(phone ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  // Un `+` explícito no es ambiguo: el número ya declara su país, así que las reglas
  // argentinas no se le aplican. Es la única forma de leer bien un +39/+351 cuyo colapso
  // del `15` también daría un local argentino válido.
  if (raw.startsWith("+")) {
    const declared = parsePhoneNumberFromString(raw);
    if (declared?.isValid()) {
      if (declared.country !== "AR") return { kind: "FOREIGN", digits };
      const local = String(declared.nationalNumber).replace(/^9/, "");
      if (isArLocal(local)) return { kind: "AR", local };
    }
  }

  for (const candidate of embedded15Candidates(digits)) {
    const salvaged = parsePhoneNumberFromString(candidate, "AR");
    if (salvaged?.isValid() && salvaged.country === "AR" && isArLocal(candidate)) {
      return { kind: "AR", local: candidate };
    }
  }

  const argentine = parsePhoneNumberFromString(digits, "AR");
  if (argentine?.isValid() && argentine.country === "AR") {
    // E.164 for an Argentine mobile carries a `9` before the area code; the platform's
    // local keyspace has always been the bare 10 digits, so it is dropped here.
    const national = String(argentine.nationalNumber);
    const local = national.length === 11 && national.startsWith("9") ? national.slice(1) : national;
    if (isArLocal(local)) return { kind: "AR", local };
  }

  // Sin `+`, un número de 10 dígitos pertenece al keyspace local argentino por construcción:
  // WhatsApp entrega E.164 completo (11+ dígitos para el extranjero, 12-13 para AR). Leerlo
  // como un E.164 corto haría que un local argentino malformado —`4584182243`, 37 casos
  // reales en las DBs de clientes— se enviara a un número danés o sueco existente. Que no
  // salga la notificación es preferible a que le llegue a un desconocido.
  if (digits.length < 11) return null;

  const international = parsePhoneNumberFromString(`+${digits}`);
  if (international?.isValid()) {
    if (international.country !== "AR") return { kind: "FOREIGN", digits };
    const local = String(international.nationalNumber).replace(/^9/, "");
    if (isArLocal(local)) return { kind: "AR", local };
  }
  return null;
};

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
   * Local canonical form for an Argentine number: 10 digits, no country code,
   * no mobile `9`, no leading `0`. Accepts everything a HIS types, embedded
   * mobile `15` included (`0351 15 456-7890` → `3514567890`).
   *
   * A foreign number is returned as E.164 digits, untouched — never mangled
   * into a look-alike local number (see {@link read}).
   */
  static normalize = (phone?: string | null): string => {
    const reading = read(phone);
    if (reading) return reading.kind === "AR" ? reading.local : reading.digits;
    // Sin lectura válida (basura, un local sin código de área) se preserva el resultado
    // histórico de los strips, para no re-keyear filas viejas que ya guardaron ese valor.
    return (phone ?? "").replace(/\D/g, "").replace(/^54/, "").replace(/^9/, "").replace(/^0/, "");
  };

  /**
   * WhatsApp canonical form (E.164 digits, no `+`).
   *
   * Argentine numbers collapse to `54` + 10 local digits — accepts `+549…`,
   * `549…`, `54…`, `0…`, the embedded `15`, and the bare 10-digit local number.
   * Note this is the platform's own key, not strict E.164: the mobile `9` is
   * dropped. Foreign numbers pass through as their E.164 digits. Returns `null`
   * when the value is not a valid number under any reading.
   */
  static toWaCanonical = (phone?: string | null): string | null => {
    const reading = read(phone);
    if (!reading) return null;
    return reading.kind === "AR" ? `54${reading.local}` : reading.digits;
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
