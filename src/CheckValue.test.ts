import { CheckValue } from "./CheckValue";

describe("CheckValue", () => {
  it("isEmptyString", () => {
    expect(CheckValue.isEmptyString("")).toBe(true);
    expect(CheckValue.isEmptyString(" ")).toBe(false);
    expect(CheckValue.isEmptyString(undefined)).toBe(false);
  });

  it("isString", () => {
    expect(CheckValue.isString("x")).toBe(true);
    expect(CheckValue.isString(1)).toBe(false);
  });

  it("isUndefined treats null and undefined as undefined", () => {
    expect(CheckValue.isUndefined(undefined)).toBe(true);
    expect(CheckValue.isUndefined(null)).toBe(true);
    expect(CheckValue.isUndefined(0)).toBe(false);
    expect(CheckValue.isUndefined("")).toBe(false);
  });

  it("isArray / isEmptyArray", () => {
    expect(CheckValue.isArray([])).toBe(true);
    expect(CheckValue.isArray({})).toBe(false);
    expect(CheckValue.isEmptyArray([])).toBe(true);
    expect(CheckValue.isEmptyArray([1])).toBe(false);
    expect(CheckValue.isEmptyArray("nope")).toBe(false);
  });

  it("isObject / isEmptyObject", () => {
    expect(CheckValue.isObject({})).toBe(true);
    expect(CheckValue.isObject(null)).toBe(false);
    expect(CheckValue.isEmptyObject({})).toBe(true);
    expect(CheckValue.isEmptyObject({ a: 1 })).toBe(false);
  });

  it("isBoolean", () => {
    expect(CheckValue.isBoolean(true)).toBe(true);
    expect(CheckValue.isBoolean(0)).toBe(false);
  });

  it("isNumber excludes NaN", () => {
    expect(CheckValue.isNumber(1)).toBe(true);
    expect(CheckValue.isNumber(NaN)).toBe(false);
    expect(CheckValue.isNumber("1")).toBe(false);
  });
});
