"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Base64 = exports.Text = exports.Number = exports.DNI = exports.URL = exports.Sex = exports.EMail = exports.Phone = void 0;
const CheckValue_1 = require("./CheckValue");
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
class Phone {
}
exports.Phone = Phone;
/** True when the value is exactly 10 digits (the local canonical form). */
Phone.isValid = (phone) => {
    return !CheckValue_1.CheckValue.isUndefined(phone) && /^[0-9]{10}$/.test(phone);
};
/**
 * Local canonical form: digits only, without country code (`54`), the mobile
 * `9`, or a leading `0` → 10 digits.
 */
Phone.normalize = (phone) => {
    return (phone ?? "").replace(/\D/g, "").replace(/^54/, "").replace(/^9/, "").replace(/^0/, "");
};
/**
 * WhatsApp canonical form: `54` + 10 local digits (no mobile `9`), matching
 * the inbound conversation keyspace. Collapses `+549…`, `549…`, `54…`, `0…`
 * and the bare 10-digit local number. Returns `null` when the input does not
 * normalize to 10 local digits (invalid number).
 */
Phone.toWaCanonical = (phone) => {
    const local = Phone.normalize(phone);
    return Phone.isValid(local) ? `54${local}` : null;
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
