"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Base64 = exports.Text = exports.Number = exports.DNI = exports.URL = exports.Sex = exports.EMail = exports.Phone = void 0;
const libphonenumber_js_1 = require("libphonenumber-js");
const CheckValue_1 = require("./CheckValue");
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
const read = (phone) => {
    const digits = String(phone ?? "").replace(/\D/g, "");
    if (!digits)
        return null;
    const argentine = (0, libphonenumber_js_1.parsePhoneNumberFromString)(digits, "AR");
    if (argentine?.isValid() && argentine.country === "AR") {
        // E.164 for an Argentine mobile carries a `9` before the area code; the platform's
        // local keyspace has always been the bare 10 digits, so it is dropped here.
        const national = String(argentine.nationalNumber);
        return { kind: "AR", local: national.length === 11 && national.startsWith("9") ? national.slice(1) : national };
    }
    const international = (0, libphonenumber_js_1.parsePhoneNumberFromString)(`+${digits}`);
    if (international?.isValid()) {
        return international.country === "AR"
            ? { kind: "AR", local: String(international.nationalNumber).replace(/^9/, "") }
            : { kind: "FOREIGN", digits };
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
class Phone {
}
exports.Phone = Phone;
/** True when the value is exactly 10 digits (the local canonical form). */
Phone.isValid = (phone) => {
    return !CheckValue_1.CheckValue.isUndefined(phone) && /^[0-9]{10}$/.test(phone);
};
/**
 * Local canonical form for an Argentine number: 10 digits, no country code,
 * no mobile `9`, no leading `0`. Accepts everything a HIS types, embedded
 * mobile `15` included (`0351 15 456-7890` → `3514567890`).
 *
 * A foreign number is returned as E.164 digits, untouched — never mangled
 * into a look-alike local number (see {@link read}).
 */
Phone.normalize = (phone) => {
    const reading = read(phone);
    if (reading)
        return reading.kind === "AR" ? reading.local : reading.digits;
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
Phone.toWaCanonical = (phone) => {
    const reading = read(phone);
    if (!reading)
        return null;
    return reading.kind === "AR" ? `54${reading.local}` : reading.digits;
};
/** Email address validation. */
class EMail {
}
exports.EMail = EMail;
/** True when the value looks like a valid email address. */
EMail.isValid = (mail) => {
    return !CheckValue_1.CheckValue.isUndefined(mail) && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(mail);
};
/** Biological sex, restricted to the platform's accepted values. */
class Sex {
}
exports.Sex = Sex;
/** Accepted values: Male, Female, Other. */
Sex.values = ["M", "F", "O"];
/** True when the value is one of {@link Sex.values}. */
Sex.isValid = (sex) => {
    return !CheckValue_1.CheckValue.isUndefined(sex) && Sex.values.includes(sex);
};
/** URL inspection helpers. */
class URL {
}
exports.URL = URL;
/** True when the URL points at localhost / loopback. */
URL.isLocalHost = (url) => {
    if (CheckValue_1.CheckValue.isUndefined(url))
        return false;
    return url.includes("localhost") || url.includes("127.0.0.1");
};
/** True when the string parses as an http/https URL. */
URL.check = (url) => {
    try {
        const parsedUrl = new globalThis.URL(url);
        return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
    }
    catch (error) {
        return false;
    }
};
/** True when the URL is an S3 (`s3.amazonaws.com`) URL. */
URL.isAWS = (url) => {
    const awsRegex = /^(https?:\/\/)?([a-z0-9-]+\.)?s3\.amazonaws\.com/;
    return awsRegex.test(url);
};
/** Path portion of the URL without the leading slash, or `""` if unparseable. */
URL.getPath = (url) => {
    try {
        const parsedUrl = new globalThis.URL(url);
        return parsedUrl.pathname.startsWith("/") ? parsedUrl.pathname.substring(1) : parsedUrl.pathname;
    }
    catch (error) {
        return "";
    }
};
/** Argentine DNI (national ID) validation. */
class DNI {
}
exports.DNI = DNI;
/** 7 or 8 digits. */
DNI.DNI_REGEX = /^\d{7,8}$/;
/** True when the value is a valid DNI. */
DNI.isValid = (dni) => {
    return !CheckValue_1.CheckValue.isUndefined(dni) && DNI.DNI_REGEX.test(dni);
};
/** Numeric coercion helpers. */
// eslint-disable-next-line @typescript-eslint/no-redeclare
class Number {
    /** Most frequent value in the array (first-seen wins on ties). */
    static calculateMode(numbers) {
        const frequency = {};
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
    static toNumber(value) {
        if (CheckValue_1.CheckValue.isUndefined(value)) {
            return undefined;
        }
        if (CheckValue_1.CheckValue.isNumber(value)) {
            return isNaN(value) ? undefined : value;
        }
        if (CheckValue_1.CheckValue.isBoolean(value)) {
            return value ? 1 : 0;
        }
        if (CheckValue_1.CheckValue.isString(value)) {
            const trimmed = value.trim();
            if (CheckValue_1.CheckValue.isEmptyString(trimmed)) {
                return undefined;
            }
            const parsed = parseFloat(trimmed);
            return isNaN(parsed) ? undefined : parsed;
        }
        return undefined;
    }
}
exports.Number = Number;
/** String helpers that tolerate undefined input. */
class Text {
}
exports.Text = Text;
/** Uppercase, or `""` when the input is undefined/null. */
Text.toUpperCase = (phrase) => {
    if (CheckValue_1.CheckValue.isUndefined(phrase))
        return "";
    return phrase.toUpperCase();
};
/** Lowercase, or `""` when the input is undefined/null. */
Text.toLowerCase = (phrase) => {
    if (CheckValue_1.CheckValue.isUndefined(phrase))
        return "";
    return phrase.toLowerCase();
};
/** Strip a run of a leading character from the start of the string. */
Text.removeLeadingCharacter = (chars, symbol) => {
    const charsArr = chars.split("");
    let slicer = 0;
    for (let i = 0; i < charsArr.length; i++) {
        if (charsArr[i] != symbol) {
            break;
        }
        slicer++;
    }
    return chars.slice(slicer);
};
/** Base64 / data-URL helpers. */
class Base64 {
}
exports.Base64 = Base64;
Base64.BASE64_REGEX = /^(?:[A-Za-z0-9+/]{4})*?(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
/** True when the value is valid base64 (bare or `data:` URL payload). */
Base64.isValid = (data) => {
    if (data.startsWith("data:")) {
        const base64Part = data.split(",")[1];
        return Base64.BASE64_REGEX.test(base64Part);
    }
    return Base64.BASE64_REGEX.test(data);
};
/** Extract the image extension from a `data:image/...;base64` URL. */
Base64.detectImageExtension = (data) => {
    const extension = data.substring("data:image/".length, data.indexOf(";base64"));
    return ("." + extension);
};
