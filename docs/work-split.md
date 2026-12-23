# Work split: TableTurn Phase 1

## Development areas
| Area | Owner | Responsibilities | Deliverables |
|---|---|---|---|
| Setup and access | Atharva | Repo, Docker, logins, roles, tenant data isolation, backup restore | Running setup, login API, tenant test |
| Menu and import | Pindi Akshaya | Prices, happy-hour prices, GST, menu and staff import | Import job, row report |
| Orders and tabs | Gundeti | Captain screen, happy hour by order time, move or join tabs, voids, 6-hour flag | Order APIs, captain screen |
| Stations and sold-out | Gouri | Station screens, sold-out, network recovery | Kitchen ticket APIs, live screens |
| Billing and day close | Atharva | Split and part payments, tab bill, day close, group view | Bill, day report |

## Shared responsibilities
| Work | Owner | Deliverables |
|---|---|---|
| Testing | Each owner for their area; Atharva sets up automated tests | Test results |
| Tenant data isolation | Atharva; each owner applies it in their APIs | Other company's records return "not found" |
| Documentation | Gouri coordinates; each owner writes their part | Design document, staff guide, release note |
| Deployment | Atharva | Render live address, health check |
