/**
 * Type/emptiness guards shared across B.Health services.
 *
 * Every method is pure and dependency-free — it inspects a value and returns a
 * boolean, never throwing. Used as the building block for the value-object
 * validators in this package.
 */
export declare class CheckValue {
    /** True when the value is exactly the empty string `""`. */
    static isEmptyString: (value?: unknown) => boolean;
    /** True when the value is a string. */
    static isString: (value?: unknown) => boolean;
    /** True when the value is `undefined` or `null`. */
    static isUndefined: (value?: unknown) => boolean;
    /** True when the value is an array. */
    static isArray: (value?: unknown) => boolean;
    /** True when the value is a non-null object (arrays included). */
    static isObject: (value?: unknown) => boolean;
    /** True when the value is an array with no elements. */
    static isEmptyArray: (value?: unknown) => boolean;
    /** True when the value is an object with no own enumerable keys. */
    static isEmptyObject: (value?: unknown) => boolean;
    /** True when the value is a boolean. */
    static isBoolean: (value?: unknown) => boolean;
    /** True when the value is a number and not `NaN`. */
    static isNumber: (value?: unknown) => boolean;
}
