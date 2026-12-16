import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateOrderPoints,
  formatQatarPhoneDisplay,
  hashCustomerPassword,
  normalizeQatarPhone,
  signCustomerToken,
  verifyCustomerPassword,
  verifyCustomerToken,
} from "../src/lib/loyalty.ts";

describe("Loyalty Points Core Utilities", () => {
  it("normalizes Qatar phone numbers consistently across 8-digit, +974, and 00974 formats", () => {
    assert.equal(normalizeQatarPhone("33626937"), "97433626937");
    assert.equal(normalizeQatarPhone("+974 3362-6937"), "97433626937");
    assert.equal(normalizeQatarPhone("0097433626937"), "97433626937");
    assert.equal(formatQatarPhoneDisplay("33626937"), "+974 33626937");
  });

  it("calculates 1 QAR = 1 Point accurately (5,000 QAR = 5,000 Points)", () => {
    assert.equal(calculateOrderPoints(5000, 1), 5000);
    assert.equal(calculateOrderPoints(4999.9, 1), 4999);
    assert.equal(calculateOrderPoints(0, 1), 0);
    assert.equal(calculateOrderPoints(-100, 1), 0);
    assert.equal(calculateOrderPoints(1000, 2), 2000);
  });

  it("hashes and verifies customer PIN/passwords securely using salted scrypt", () => {
    const hash1 = hashCustomerPassword("4829");
    const hash2 = hashCustomerPassword("4829");
    assert.notEqual(hash1, hash2); // unique salts
    assert.equal(verifyCustomerPassword("4829", hash1), true);
    assert.equal(verifyCustomerPassword("0000", hash1), false);
    assert.equal(verifyCustomerPassword("4829", null), false);
  });

  it("signs and verifies customer HMAC session tokens and rejects tampered tokens", () => {
    const token = signCustomerToken({
      customerId: "cust-123",
      phone: "97433626937",
      name: "Ahmed Al-Thani",
      role: "customer",
      loggedAt: new Date().toISOString(),
    });
    const verified = verifyCustomerToken(token);
    assert.ok(verified);
    assert.equal(verified.customerId, "cust-123");
    assert.equal(verified.phone, "97433626937");

    // Tampered token must fail
    const [payload, sig] = token.split(".");
    assert.equal(verifyCustomerToken(`${payload}.tampered${sig}`), null);
    assert.equal(verifyCustomerToken("invalid"), null);
  });
});
