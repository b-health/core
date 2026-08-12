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

    it("collapses the embedded mobile 15 after the area code (HIS input)", () => {
      expect(Phone.normalize("351154567890")).toBe("3514567890"); // área de 3 (Córdoba)
      expect(Phone.normalize("0351 15 456-7890")).toBe("3514567890");
      expect(Phone.normalize("111534567890")).toBe("1134567890"); // área de 2 (AMBA)
      expect(Phone.normalize("354115123456")).toBe("3541123456"); // área de 4
    });

    it("only drops the 15 when the result is exactly 10 digits", () => {
      expect(Phone.normalize("35115456789")).toBe("35115456789"); // 11 dígitos: no se toca
      expect(Phone.normalize("3511545678901")).toBe("3511545678901"); // 13 dígitos: no se toca
    });

    it("no aplica las reglas argentinas a un extranjero sin lectura AR posible", () => {
      expect(Phone.normalize("528151234567")).toBe("528151234567"); // +52 81 5123 4567 (Monterrey)
      expect(Phone.normalize("571512345678")).toBe("571512345678"); // Colombia
      expect(Phone.normalize("581512345678")).toBe("581512345678"); // Venezuela
    });

    it("resuelve a favor de Argentina cuando ambas lecturas son válidas", () => {
      // Colisión inherente: el colapso del 15 deja un local AR que libphonenumber también
      // valida, así que los dígitos no alcanzan para decidir. Gana AR, como está documentado
      // — y los datos lo respaldan: 104 teléfonos reales de pacientes (73 de fucdim, área
      // 353 = Villa María) solo se leen bien por acá. El costo es que un +39/+351/+30 con un
      // 15 en esa posición se sigue leyendo como argentino; eso solo lo arregla saber por
      // qué puerta entró el número (HIS vs WhatsApp).
      expect(Phone.normalize("353415580557")).toBe("3534580557"); // fucdim, Villa María
      expect(Phone.normalize("265215346392")).toBe("2652346392"); // San Luis
      expect(Phone.normalize("380415682916")).toBe("3804682916"); // La Rioja
      expect(Phone.normalize("383315544430")).toBe("3833544430"); // Catamarca
    });

    it("lee como argentino un local pelado cuyo área choca con un código de país", () => {
      // 67 filas reales de prod (hospital 12, Córdoba interior) rompían si la lectura
      // internacional iba primero: 358 es Finlandia, 352 Luxemburgo, 261 Madagascar,
      // 381 Serbia, 297 Aruba. Argentina va primero, siempre.
      expect(Phone.normalize("3585044082")).toBe("3585044082"); // área 358 (San Francisco)
      expect(Phone.normalize("3525306912")).toBe("3525306912"); // área 352
      expect(Phone.normalize("2614567890")).toBe("2614567890"); // área 261 (Mendoza)
      expect(Phone.normalize("3814567890")).toBe("3814567890"); // área 381 (Tucumán)
      expect(Phone.normalize("2974567890")).toBe("2974567890"); // área 297 (Comodoro)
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

    it("passes through foreign E.164 numbers untouched (CU-86bbc1ur6)", () => {
      expect(Phone.toWaCanonical("393756473747")).toBe("393756473747"); // Italia
      expect(Phone.toWaCanonical("+39 375 647 3747")).toBe("393756473747");
      expect(Phone.toWaCanonical("59172108250")).toBe("59172108250"); // Bolivia
      expect(Phone.toWaCanonical("5511987654321")).toBe("5511987654321"); // Brasil
      expect(Phone.toWaCanonical("12025550123")).toBe("12025550123"); // US
      expect(Phone.toWaCanonical("34612345678")).toBe("34612345678"); // España
    });

    it("is idempotent for foreign numbers", () => {
      expect(Phone.toWaCanonical(Phone.toWaCanonical("393756473747")!)).toBe("393756473747");
    });

    it("no lee como argentino a un extranjero sin lectura AR posible", () => {
      // Con la tabla hecha a mano, la regla del 15 colapsaba México a "545281234567".
      expect(Phone.toWaCanonical("528151234567")).toBe("528151234567"); // México
      expect(Phone.toWaCanonical("+52 81 5123 4567")).toBe("528151234567");
      // Móviles de ejemplo de libphonenumber, en E.164 sin `+` como los entrega WhatsApp.
      expect(Phone.toWaCanonical("905012345678")).toBe("905012345678"); // Turquía
      expect(Phone.toWaCanonical("573211234567")).toBe("573211234567"); // Colombia
      expect(Phone.toWaCanonical("393123456789")).toBe("393123456789"); // Italia
      expect(Phone.toWaCanonical("59171234567")).toBe("59171234567"); // Bolivia
    });

    it("respeta el + cuando viene explícito", () => {
      // Un número con prefijo internacional explícito no es ambiguo, así que la lectura
      // AR no se le aplica ni cuando el colapso del 15 daría un local válido.
      expect(Phone.toWaCanonical("+39 331 512 3456")).toBe("393315123456");
      expect(Phone.toWaCanonical("+351 21 512 3456")).toBe("351215123456");
    });

    it("un local pelado con área que choca con un código de país sigue siendo argentino", () => {
      // Éste es el caso que se rompía de verdad en prod: 67 conversaciones del hospital 12
      // habrían pasado a enviarse sin el 54, a un destinatario equivocado.
      expect(Phone.toWaCanonical("3585044082")).toBe("543585044082");
      expect(Phone.toWaCanonical("2614567890")).toBe("542614567890");
      expect(Phone.toWaCanonical("3814567890")).toBe("543814567890");
    });

    it("resolves the Córdoba-351 vs Portugal-+351 collision Argentina-first", () => {
      expect(Phone.toWaCanonical("351154567890")).toBe("543514567890"); // 15 incrustado → AR
      expect(Phone.toWaCanonical("351212345678")).toBe("351212345678"); // PT legítimo (351 + 2...)
    });

    it("reads a bare 10-digit number as local AR, never as short foreign E.164", () => {
      expect(Phone.toWaCanonical("3513290031")).toBe("543513290031");
    });

    it("returns null for an unknown country code or a broken 54-number", () => {
      expect(Phone.toWaCanonical("99912345678901")).toBeNull();
      expect(Phone.toWaCanonical("5412345")).toBeNull();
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
