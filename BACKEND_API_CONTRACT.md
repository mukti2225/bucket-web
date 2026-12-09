# Backend API Contract — Florétta (`buket-web`)

Dokumen ini adalah kontrak REST API antara **Frontend (`buket-web` / Next.js)** dan **Backend (NestJS + PostgreSQL + Midtrans)** sesuai acuan [AGENTS.md](./AGENTS.md) dan implementasi di `services/` serta `types/index.ts`.

---

## 1. Konfigurasi Dasar

- **Base URL**: `NEXT_PUBLIC_API_URL` (contoh: `http://localhost:3001/api/v1`)
- **Content-Type**: `application/json`
- **Credentials**: Frontend selalu mengirim `credentials: "include"` pada setiap request (mendukung HttpOnly session/JWT cookie). Jika backend juga mengembalikan `accessToken` di payload login/register, frontend otomatis mengirim header `Authorization: Bearer <accessToken>`.
- **CORS (Backend)**:
  - `origin`: `http://localhost:3000` (atau `NEXT_PUBLIC_APP_URL`)
  - `credentials`: `true`
  - `allowedHeaders`: `["Content-Type", "Authorization"]`
  - `methods`: `["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]`

---

## 2. Format Response Standar (`ApiResponse<T>`)

### Success
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data tidak valid",
    "fields": {
      "email": "Email sudah terdaftar"
    }
  }
}
```

Kode error yang ditangani khusus oleh frontend:
- `401 Unauthorized` → frontend otomatis menghapus token sesi dan mengarahkan ke `/login` pada route terproteksi (`/account`, `/admin`).
- `VALIDATION_ERROR` (400/422) → `error.fields` dipetakan langsung ke input form terkait.

---

## 3. Data Models Utama (`types/index.ts`)

### `User`
```ts
interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "CUSTOMER" | "ADMIN";
  avatarUrl?: string;
}
```

---

## 4. Authentication & Profile Endpoints

Digunakan oleh [auth.service.ts](./services/auth.service.ts) dan [auth.store.ts](./store/auth.store.ts).

### 4.1 Register Customer
- **Endpoint**: `POST /auth/register`
- **Auth**: Public
- **Request Body**:
```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "phone": "081234567890",
  "password": "password123"
}
```
> `phone` bersifat opsional. Backend wajib melakukan hashing password (bcrypt/argon2), menyimpan user ke PostgreSQL dengan role default `"CUSTOMER"`, dan menolak email duplikat (`409` / `VALIDATION_ERROR` dengan `error.fields.email`).

- **Response `201 Created`**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "usr_01",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "phone": "081234567890",
      "role": "CUSTOMER"
    },
    "accessToken": "<optional-jwt-if-not-cookie-only>"
  }
}
```

### 4.2 Login
- **Endpoint**: `POST /auth/login`
- **Auth**: Public
- **Request Body**:
```json
{
  "email": "budi@example.com",
  "password": "password123"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "usr_01",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "phone": "081234567890",
      "role": "CUSTOMER"
    },
    "accessToken": "<optional-jwt-if-not-cookie-only>"
  }
}
```
- **Error `401 Unauthorized`**:
```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Email atau kata sandi salah."
  }
}
```

### 4.3 Get Current User (Session Hydration)
- **Endpoint**: `GET /auth/me`
- **Auth**: Authenticated (Cookie / Bearer Token)
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "id": "usr_01",
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "phone": "081234567890",
    "role": "CUSTOMER"
  }
}
```
- **Error `401 Unauthorized`**: Mengembalikan `{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "..." } }`.

### 4.4 Logout
- **Endpoint**: `POST /auth/logout`
- **Auth**: Authenticated / Public
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": null
}
```
> Backend menghapus HttpOnly auth cookie (dan me-revoke refresh token jika ada).

### 4.5 Forgot Password
- **Endpoint**: `POST /auth/forgot-password`
- **Auth**: Public
- **Request Body**:
```json
{
  "email": "budi@example.com"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "message": "Jika email terdaftar, tautan pemulihan telah dikirim."
  }
}
```

### 4.6 Update Profile
- **Endpoint**: `PATCH /auth/profile`
- **Auth**: Authenticated
- **Request Body**:
```json
{
  "name": "Budi Santoso",
  "phone": "081234567890"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "id": "usr_01",
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "phone": "081234567890",
    "role": "CUSTOMER"
  }
}
```

---

## 5. Product Endpoints

Digunakan oleh [product.service.ts](./services/product.service.ts).

- `GET /products`
  - Query opsional: `category`, `occasion`, `search`, `minPrice`, `maxPrice`
  - Response: `ApiResponse<Product[]>`
- `GET /products/:slug`
  - Response: `ApiResponse<Product>`

---

## 6. Order & Tracking Endpoints

Digunakan oleh [order.service.ts](./services/order.service.ts).

- `GET /orders` (Authenticated — Customer melihat order miliknya; Admin melihat semua order)
  - Response: `ApiResponse<Order[]>`
- `GET /orders/:orderNumber` (Customer / Public tracking sesuai kebijakan backend)
  - Response: `ApiResponse<Order>`
  - Catatan `AGENTS.md`: field internal florist (`qcNote`) sebaiknya tidak dikirim ke endpoint customer-facing.
- `POST /orders` (Authenticated / Checkout — untuk membuat order baru dan menghitung total harga secara authoritative di backend)
  - Request Body: items (`productId`, `variantId`, `addonIds`, `quantity`, `floristNote`), `recipient`, `delivery`, `messageCard`.
  - Response: `ApiResponse<Order>`
- `POST /orders/:orderNumber/status` (**Admin Only**)
  - Request Body: `{ "status": "MENUNGGU_PEMBAYARAN" | "SEDANG_DIRANGKAI" | "QUALITY_CHECK" | "DIKIRIM" | "SELESAI", "qcPhotoUrl"?: string, "qcPhotoTimestamp"?: string, "qcNote"?: string }`
  - Response: `ApiResponse<Order>`

---

## 7. Recipients & Reminders Endpoints (Account)

Saat ini [recipient.service.ts](./services/recipient.service.ts) dan [reminder.service.ts](./services/reminder.service.ts) masih memakai state in-memory. Untuk integrasi penuh ke database, backend perlu menyediakan:

- **Recipients (`Authenticated`)**:
  - `GET /recipients` → `ApiResponse<Recipient[]>`
  - `POST /recipients` → `ApiResponse<Recipient>`
  - `PATCH /recipients/:id` → `ApiResponse<Recipient>`
  - `DELETE /recipients/:id` → `ApiResponse<boolean>`
- **Important Dates / Reminders (`Authenticated`)**:
  - `GET /reminders` → `ApiResponse<ImportantDate[]>`
  - `POST /reminders` → `ApiResponse<ImportantDate>`
  - `DELETE /reminders/:id` → `ApiResponse<boolean>`

---

## 8. Payment (Midtrans) & Delivery Endpoints (Belum Terimplementasi di Frontend)

File [payment.service.ts](./services/payment.service.ts) dan [delivery.service.ts](./services/delivery.service.ts) masih kosong. Endpoint yang direncanakan sesuai [AGENTS.md](./AGENTS.md):

- **Payment (Midtrans)**:
  - `POST /payments/create` — Body: `{ "orderNumber": string }` → mengembalikan Snap token / redirect URL dari Midtrans.
  - `GET /payments/:orderNumber/status` → mengembalikan status authoritative (`UNPAID` | `PENDING` | `PAID` | `FAILED` | `EXPIRED` | `REFUNDED`).
- **Delivery**:
  - `GET /delivery/slots` — slot tanggal & jam pengiriman yang tersedia.
  - `POST /delivery/estimate` — estimasi ongkos kirim berdasarkan kota/kode pos.
