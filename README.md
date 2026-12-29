# TableTurn-Ordering-System
Beach Shack Tab, Ordering and Kitchen Management System

## Orders

Run locally: `STAFF_KEYS=my-local-key:sunset QR_SECRET=my-local-secret docker compose up --build`

| Address | Use |
|---|---|
| `POST /api/v1/orders` | Body: `{"outletId":"BAGA","place":"T4","source":"captain","items":[{"code":"SS057","quantity":1}]}` |
| `GET /api/v1/orders/{id}` | One order with lines, status and total |
| `POST /api/v1/orders/{id}/status` | Body: `{"status":"PREPARING"}`. Order: PLACED, PREPARING, READY, SERVED |

Staff send the header `x-staff-key`. Table QR guests send `x-table-token`. This is temporary until login is built.

Tests need an empty test database in `DATABASE_URL` (they clear the order tables): `cd server && npm run build && npm test`

On Render, set `DATABASE_URL`, `STAFF_KEYS` and `QR_SECRET`.
