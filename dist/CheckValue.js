"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CheckValue = void 0;
/**
 * Type/emptiness guards shared across B.Health services.
 *
 * Every method is pure and dependency-free — it inspects a value and returns a
 * boolean, never throwing. Used as the building block for the value-object
 * validators in this package.
 */
class CheckValue {
}
exports.CheckValue = CheckValue;
/** True when the value is exactly the empty string `""`. */
CheckValue.isEmptyString = (value) => {
    return value === "";
};
/** True when the value is a string. */
CheckValue.isString = (value) => {
    return typeof value === "string";
};
/** True when the value is `undefined` or `null`. */
CheckValue.isUndefined = (value) => {
    return value === undefined || value === null;
};
/** True when the value is an array. */
CheckValue.isArray = (value) => {
    return Array.isArray(value);
};
/** True when the value is a non-null object (arrays included). */
CheckValue.isObject = (value) => {
    return value !== null && typeof value === "object";
};
/** True when the value is an array with no elements. */
CheckValue.isEmptyArray = (value) => {
    return Array.isArray(value) && value.length === 0;
};
/** True when the value is an object with no own enumerable keys. */
CheckValue.isEmptyObject = (value) => {
    return CheckValue.isObject(value) && Object.keys(value).length === 0;
};
/** True when the value is a boolean. */
CheckValue.isBoolean = (value) => {
    return typeof value === "boolean";
};
/** True when the value is a number and not `NaN`. */
CheckValue.isNumber = (value) => {
    return typeof value === "number" && !isNaN(value);
};
