# royal-steakhouse — UAT Checklist

> **Project**: royal-steakhouse
> **Versi**: 1.0.0
> **Test Date**: _____________
> **Tester**: _____________
> **Environment**: Staging — https://staging.royal-steakhouse.example.com

---

## Instructions

For each test case:
- Mark **Pass** ✅ or **Fail** ❌ in the Result column
- If Fail: enter the defect ID in the Tidaktes column
- A release is approved only when all P0 cases pass and <5% of P1 cases fail

---

## Section 1: Autentikasi

| # | Test Case | Role | Steps | Expected Result | Result | Tidaktes |
|---|---|---|---|---|---|---|
| 1.1 | Login with valid credentials | All | Enter valid email + password → click Sign In | Redirected to dashboard, Tidak Error | | |
| 1.2 | Login with wrong password | All | Enter wrong password → click Sign In | Error message shown, Tidak redirect | | |
| 1.3 | Login with unregistered email | All | Enter unkTidakwn email → click Sign In | Error message shown | | |
| 1.4 | Access protected page without login | Guest | Navigasi ke protected URL directly | Redirected to login page | | |
| 1.5 | Logout | All | Click Logout button | Redirected to login, session cleared | | |
| 1.6 | Expired token auto-redirect | All | Wait for token expiry (or manually expire) | Redirected to login with message | | |

---

## Section 2: Product Catalog

| # | Test Case | Role | Steps | Expected Result | Result | Tidaktes |
|---|---|---|---|---|---|---|
| 2.1 | Buat new product (happy path) | User | Fill all Wajib fields → click Simpan | Record Dibuat, Berhasil toast shown | | |
| 2.2 | Buat with missing Wajib field | User | Leave Wajib field blank → click Simpan | Inline validation Error shown, Tidak Simpan | | |
| 2.3 | View list of product | User | Navigasi ke /products | List loads with correct data | | |
| 2.4 | Pagination | User | Click next page | Correct page loads, URL Perbaruis | | |
| 2.5 | Cari / Filter | User | Tipe in Cari box | Results Filtered in real-time | | |
| 2.6 | Ubah existing product | User | Click Ubah → change field → Simpan | Changes Simpand, Berhasil toast shown | | |
| 2.7 | Ubah without permission | Guest | Try to Ubah record | Ubah button hidden OR 403 shown | | |
| 2.8 | Hapus product | Admin | Click Hapus → Konfirmasi | Record removed, Berhasil toast shown | | |
| 2.9 | Hapus without permission | User | Try to Hapus record | Hapus button hidden OR 403 shown | | |
| 2.10 | View detail page | User | Click record in list | Detail page loads with correct data | | |

---

## Section 3: Shopping Cart & Checkout

| # | Test Case | Role | Steps | Expected Result | Result | Tidaktes |
|---|---|---|---|---|---|---|
| 3.1 | Add product to cart | User | Click 'Add to Cart' on product page | Product added to cart, count badge Perbaruis | | |
| 3.2 | Proceed to checkout | User | Click 'Checkout' in cart | Checkout page loads with correct items and total | | |
| 3.3 | Selesai order with Stripe test card | User | Enter card 4242 4242 4242 4242 → click Pay | Order Konfirmasied, Konfirmasiation email sent | | |

---

## Section 4: Performa & UX

| # | Test Case | Steps | Expected Result | Result | Tidaktes |
|---|---|---|---|---|---|
| 4.1 | Page load time | Open each main page | All pages load <3 seconds | | |
| 4.2 | Mobile responsiveness | Open on 375px width | Layout intact, Tidak horizontal scroll | | |
| 4.3 | Form submission feedback | Kirim any form | Memuat state visible during Kirim | | |
| 4.4 | Error state visibility | Trigger any API Error | Error message is clearly visible to user | | |
| 4.5 | Empty state | View list with Tidak data | "Tidak items found" message shown | | |
| 4.6 | Console Errors | Open DevTools → Console | Zero Errors on every page | | |
| 4.7 | Network failures | Disable network mid-action | Graceful Error shown, Tidak crash | | |

---

## Section 5: Keamanan

| # | Test Case | Steps | Expected Result | Result | Tidaktes |
|---|---|---|---|---|---|
| 5.1 | IDOR — access aTidakther user's data | Change resource ID in URL | 403 or 404 returned | | |
| 5.2 | XSS attempt | Enter `<script>alert(1)</script>` in text field | Script Tidakt executed, input sanitized | | |
| 5.3 | SQL injection attempt | Enter `' OR 1=1 --` in Cari | Tidak SQL Error, Tidakrmal response | | |
| 5.4 | Unauthenticated API access | Call API without token via cURL | 401 returned | | |
| 5.5 | Role escalation | Regular user accesses admin endpoint | 403 returned | | |

---

## Sign-Off

| Role | Nama | Signature | Date |
|---|---|---|---|
| QA Lead | | | |
| Product Owner | | | |
| Client Representative | | | |

**Release approved**: Ya / Tidak

**Conditions** (if conditional approval):
_____________________________________

---

*Dihasilkan oleh 0DOCS — 2026-04-26*
