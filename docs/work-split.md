# Work split: TableTurn Phase 1

## Development areas
| Area | Owner | Responsibilities | Deliverables |
|---|---|---|---|
| Setup and access | Atharva | Repo, Docker, logins, roles, central tenant data isolation, backup restore | Running setup, login API, tenant isolation layer |
| Menu and import | Akshaya | Prices, happy-hour prices, GST, menu and staff import, safe re-import without duplicates (idempotent) | Import job, row-level success and error report |
| Orders and tabs | Gundeti | Captain screen, happy hour by order time, move or join tabs, voids, 6-hour flag | Order APIs, captain screen |
| Stations and sold-out | Gouri | Station screens, sold-out, network recovery | Kitchen ticket APIs, live screens |
| Billing and day close | Akshaya | Split and part payments, tab bill, day close, group view | Bill, day report |

## Shared responsibilities
| Work | Owner | Deliverables |
|---|---|---|
| Testing | Each owner for their area; Atharva sets up automated tests | API, import and tenant isolation test results |
| Tenant data isolation | Atharva builds it centrally; every API owner enforces it | Other company's records return "not found" |
| Documentation | Gouri coordinates; each owner writes their part | Design document, staff guide, release note |
| Deployment | Atharva | Render live address, health check |

## Client requirements pending confirmation
Marissa's questions 5 to 10 and 12 to 16 are undecided. Our handling of them stays marked as an assumption, pending her confirmation.

## Workload
There are 4 members and 5 areas, so Akshaya holds Menu and import, and Billing and day close. The team will review the workload at the end of week 2.
