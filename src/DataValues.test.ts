import { Phone, EMail, Sex, URL, DNI, Number, Text, Base64 } from "./DataValues";

describe("Phone", () => {
  describe("isValid", () => {
    it("accepts exactly 10 digits", () => {
      expect(Phone.isValid("3513290031")).toBe(true);
    });
    it("rejects wrong length, non-digits and undefined", () => {
      expect(Phone.isValid("12345")).toBe(false);
      expect(Phone.isValid("35132900311")).toBe(false);
      expect(Phone.isValid("351329003a")).toBe(false);
      expect(Phone.isValid(undefined)).toBe(false);
    });
  });

  describe("normalize", () => {
    it("strips country code, mobile 9 and leading 0 → 10 digits", () => {
      expect(Phone.normalize("5493513290031")).toBe("3513290031");
      expect(Phone.normalize("543513290031")).toBe("3513290031");
      expect(Phone.normalize("03513290031")).toBe("3513290031");
      expect(Phone.normalize("3513290031")).toBe("3513290031");
    });
  });

  describe("toWaCanonical", () => {
    it("keeps a wa_id already in canonical form (54 + 10 digits)", () => {
      expect(Phone.toWaCanonical("543513290031")).toBe("543513290031");
    });
    it("strips the mobile 9 from a Kapso wa_id (549...)", () => {
      expect(Phone.toWaCanonical("5493513290031")).toBe("543513290031");
    });
    it("adds country code to a bare 10-digit local number (staff input)", () => {
      expect(Phone.toWaCanonical("3513290031")).toBe("543513290031");
    });
    it("strips a leading + / 0 and non-digits", () => {
      expect(Phone.toWaCanonical("+54 9 3513 29-0031")).toBe("543513290031");
      expect(Phone.toWaCanonical("03513290031")).toBe("543513290031");
    });
    it("is idempotent", () => {
      expect(Phone.toWaCanonical(Phone.toWaCanonical("5493513290031")!)).toBe("543513290031");
    });
    it("returns null for invalid / empty input", () => {
      expect(Phone.toWaCanonical("12345")).toBeNull();
      expect(Phone.toWaCanonical("")).toBeNull();
      expect(Phone.toWaCanonical(undefined)).toBeNull();
    });
  });
});

describe("EMail", () => {
  it("validates addresses", () => {
    expect(EMail.isValid("user@example.com")).toBe(true);
    expect(EMail.isValid("a.b+c@sub.domain.co")).toBe(true);
    expect(EMail.isValid("notanemail")).toBe(false);
    expect(EMail.isValid("user@nodot")).toBe(false);
    expect(EMail.isValid(undefined)).toBe(false);
  });
});

describe("Sex", () => {
  it("accepts only M/F/O", () => {
    expect(Sex.isValid("M")).toBe(true);
    expect(Sex.isValid("F")).toBe(true);
    expect(Sex.isValid("O")).toBe(true);
    expect(Sex.isValid("X")).toBe(false);
    expect(Sex.isValid(undefined)).toBe(false);
  });
});

describe("URL", () => {
  it("isLocalHost", () => {
    expect(URL.isLocalHost("http://localhost:3000")).toBe(true);
    expect(URL.isLocalHost("http://127.0.0.1")).toBe(true);
    expect(URL.isLocalHost("https://bhealth.com.ar")).toBe(false);
    expect(URL.isLocalHost(undefined)).toBe(false);
  });
  it("check", () => {
    expect(URL.check("https://bhealth.com.ar")).toBe(true);
    expect(URL.check("ftp://x")).toBe(false);
    expect(URL.check("not a url")).toBe(false);
  });
  it("isAWS", () => {
    expect(URL.isAWS("https://my-bucket.s3.amazonaws.com/key")).toBe(true);
    expect(URL.isAWS("https://bhealth.com.ar")).toBe(false);
  });
  it("getPath", () => {
    expect(URL.getPath("https://x.com/a/b.png")).toBe("a/b.png");
    expect(URL.getPath("garbage")).toBe("");
  });
});

describe("DNI", () => {
  it("accepts 7-8 digits", () => {
    expect(DNI.isValid("1234567")).toBe(true);
    expect(DNI.isValid("12345678")).toBe(true);
    expect(DNI.isValid("123456")).toBe(false);
    expect(DNI.isValid("123456789")).toBe(false);
    expect(DNI.isValid(undefined)).toBe(false);
  });
});

describe("Number", () => {
  it("calculateMode returns the most frequent value", () => {
    expect(Number.calculateMode([1, 2, 2, 3])).toBe(2);
  });
  it("toNumber coerces numbers, booleans and numeric strings", () => {
    expect(Number.toNumber(4)).toBe(4);
    expect(Number.toNumber(NaN)).toBeUndefined();
    expect(Number.toNumber(true)).toBe(1);
    expect(Number.toNumber(false)).toBe(0);
    expect(Number.toNumber(" 3.5 ")).toBe(3.5);
    expect(Number.toNumber("")).toBeUndefined();
    expect(Number.toNumber("abc")).toBeUndefined();
    expect(Number.toNumber(undefined)).toBeUndefined();
  });
});

describe("Text", () => {
  it("toUpperCase / toLowerCase tolerate undefined", () => {
    expect(Text.toUpperCase("abc")).toBe("ABC");
    expect(Text.toLowerCase("ABC")).toBe("abc");
    expect(Text.toUpperCase(undefined as unknown as string)).toBe("");
  });
  it("removeLeadingCharacter strips a run of the leading char", () => {
    expect(Text.removeLeadingCharacter("000123", "0")).toBe("123");
    expect(Text.removeLeadingCharacter("123", "0")).toBe("123");
  });
});

describe("Base64", () => {
  it("isValid for bare and data-URL payloads", () => {
    expect(Base64.isValid("aGVsbG8=")).toBe(true);
    expect(Base64.isValid("data:image/png;base64,aGVsbG8=")).toBe(true);
  });
  it("detectImageExtension", () => {
    expect(Base64.detectImageExtension("data:image/png;base64,aGVsbG8=")).toBe(".png");
  });
});
