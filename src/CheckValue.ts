/**
 * Type/emptiness guards shared across B.Health services.
 *
 * Every method is pure and dependency-free — it inspects a value and returns a
 * boolean, never throwing. Used as the building block for the value-object
 * validators in this package.
 */
export class CheckValue {
  /** True when the value is exactly the empty string `""`. */
  static isEmptyString = (value?: unknown): boolean => {
    return value === "";
  };

  /** True when the value is a string. */
  static isString = (value?: unknown): boolean => {
    return typeof value === "string";
  };

  /** True when the value is `undefined` or `null`. */
  static isUndefined = (value?: unknown): boolean => {
    return value === undefined || value === null;
  };

  /** True when the value is an array. */
  static isArray = (value?: unknown): boolean => {
    return Array.isArray(value);
  };

  /** True when the value is a non-null object (arrays included). */
  static isObject = (value?: unknown): boolean => {
    return value !== null && typeof value === "object";
  };

  /** True when the value is an array with no elements. */
  static isEmptyArray = (value?: unknown): boolean => {
    return Array.isArray(value) && value.length === 0;
  };

  /** True when the value is an object with no own enumerable keys. */
  static isEmptyObject = (value?: unknown): boolean => {
    return CheckValue.isObject(value) && Object.keys(value as object).length === 0;
  };

  /** True when the value is a boolean. */
  static isBoolean = (value?: unknown): boolean => {
    return typeof value === "boolean";
  };

  /** True when the value is a number and not `NaN`. */
  static isNumber = (value?: unknown): boolean => {
    return typeof value === "number" && !isNaN(value);
  };
}
