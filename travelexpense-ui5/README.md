# Travel & Expense Reimbursement — Frontend (SAPUI5, for SAP Web IDE / Neo)

A freestyle SAPUI5 app that consumes the standalone `travelexpense` XSC backend
(the `.xsodata` service + four `.xsjs` action endpoints) and deploys to an
SAP Cloud Platform **Neo** subaccount as an HTML5 application.

Single app, all screens reachable from the side navigation (no login / role
gating — anyone can see the Employee, Manager and Finance screens).

## Structure

```
webapp/
  neo-app.json          — routes /destinations/travelexpense_backend/* to the
                           "travelexpense_backend" HTTP destination; also
                           routes /resources & /test-resources to the sapui5
                           service. This file (not a separate root folder) is
                           what SAP Web IDE's "Deploy to SAP Cloud Platform"
                           (Neo) zips up.
  manifest.json          — app descriptor: OData model at
                           /destinations/travelexpense_backend/travelexpense.xsodata/,
                           routing table, i18n, sap.tnt/sap.f/sap.m deps
  index.html             — bootstrap
  Component.js           — root component; exposes getServiceBasePath() for
                           the raw .xsjs calls
  model/
    formatter.js          — status colors/icons, currency, date, yes/no, stage
    models.js              — device model helper
  util/
    XsjsClient.js          — thin fetch/jQuery.ajax wrapper for the 4 XSJS
                              endpoints (submitrequest, travelapproval,
                              expenseapproval, overlimitexpenses)
  controller/ + view/      — BaseController + 9 screens (see below)
  fragment/                — 4 reusable dialogs (new request, new claim,
                              process travel approval, process expense approval)
  i18n/i18n.properties
  css/style.css
```

## Screens

| Route | View | Purpose |
|---|---|---|
| `` / `dashboard` | Dashboard | live tile counts, quick nav |
| `travelRequests` | TravelRequests | list + create Draft + Submit |
| `travelRequests/{id}` | TravelRequestDetail | full detail, inline approval action, expense claims, approval history |
| `travelApprovals` | TravelApprovals | Manager / Finance queues with Approve/Reject dialogs |
| `expenseClaims` | ExpenseClaims | list + create |
| `expenseApprovals` | ExpenseApprovals | pending claims + Over-Limit exceptions report |
| `policies` | Policies | read-only `ExpensePolicies` |
| `employees` | Employees | read-only `Employees` |

## How the OData vs. XSJS split is handled

- Everything CRUD (`Employees`, `TravelRequests`, `ExpenseClaims`,
  `ExpensePolicies`, `ApprovalLogs`, and the read-only `ExpenseClaimDetails`
  view entity) goes through the **named OData model** (`""`) configured in
  `manifest.json` → `sap.app/dataSources/mainService`.
- The four **business-logic actions** that only exist as hand-written `.xsjs`
  HTTP endpoints (`submitrequest.xsjs`, `travelapproval.xsjs`,
  `expenseapproval.xsjs`, `overlimitexpenses.xsjs`) are called directly via
  `util/XsjsClient.js`, using `Component#getServiceBasePath()`
  (`/destinations/travelexpense_backend/`) as the base URL — they are **not**
  modeled as OData function imports, because the backend doesn't expose them
  that way.
- **Known gap, by design of the backend, not the frontend:** the `.xsodata`
  service has no insert-exit wiring `TravelRequestIdSeq` / `ExpenseIdSeq` into
  OData `POST` creates, so `TRAVEL_REQUEST_ID` / `EXPENSE_ID` are generated
  client-side (read current max via `$orderby ... desc&$top=1`, add 1) in
  `TravelRequests.controller.js` / `TravelRequestDetail.controller.js` /
  `ExpenseClaims.controller.js`. This is a reasonable stop-gap for a demo but
  has an obvious race condition under concurrent creators — the real fix is
  an insert-exit or a dedicated `.xsjs` "create" endpoint on the backend side,
  the same way `submitrequest.xsjs` exists for the status transition.

## Importing into SAP Web IDE / Business Application Studio

1. Backend must already be imported, activated, seeded, and reachable (see
   the backend project's own README) at
   `https://<host>:<port>/travelexpense/services/travelexpense.xsodata/`.
2. In BTP Cockpit (Neo subaccount) → Connectivity → Destinations, create
   `travelexpense_backend`:
   - **URL**: the HANA host/port up to and including `.../travelexpense`
     (i.e. one level above `services/`)
   - **Proxy Type**: `Internet` if the HANA instance is reachable directly,
     or `OnPremise` (via Cloud Connector, HTTP virtual host mapped to the
     same host/port) if it's only reachable internally
   - **Authentication**: match whatever the backend's `.xsaccess` expects —
     seed config here has `"authentication": null`, i.e. no auth, so
     `NoAuthentication` is fine for a first test; tighten this before any
     real deployment
   - **Additional Properties**: `HTML5.DynamicDestination = true`
     (required for any destination consumed by an HTML5 app on Neo)
3. In Web IDE: File → Import → File/Project, point at this `webapp/` folder
   (or the zip containing it) as a new SAPUI5 project.
4. Run the app (Run → Run as → Web Application) to sanity-check it can reach
   the destination before deploying.

## Deploying to Neo

1. Right-click the project → **Deploy → Deploy to SAP Cloud Platform**.
2. Choose the Neo account/subaccount, application name (e.g.
   `travelexpense-ui`), and confirm.
3. Once deployed, open Cockpit → Java Applications (Neo) →
   `travelexpense-ui` → confirm it's **Started**, and that the
   `travelexpense_backend` destination is listed and bound.
4. Open the app URL Cockpit shows; the side nav should load and the
   Dashboard tiles should populate from the seeded data (one Finance
   Approved trip, one waiting for Finance, one waiting for Manager — as
   described in the backend README).

## Local testing without a Neo deployment

Web IDE's built-in "Run" also proxies through destinations defined in your
Web IDE workspace preferences, so the same `travelexpense_backend`
destination (created the same way as in Cockpit) lets you run/debug the app
directly from Web IDE before ever deploying to Neo.

## Extending later

- If role-based access becomes a requirement, the existing `.hdbrole`
  artifacts (`Employee`, `Manager`, `Finance`) are already there on the
  backend — the natural next step on the frontend would be a login screen
  reading the caller's role (e.g. via `XSUserInfo` if you turn authentication
  back on) and gating the side-nav items by role instead of showing all of
  them, as it does today.
- A CDS/CAP-based rewrite of the backend can keep this exact UI5 project;
  only `manifest.json`'s `dataSources.mainService.uri` and
  `util/XsjsClient.js`'s base path (and however the 4 actions get exposed —
  ideally as CAP custom actions instead of raw XSJS) would need to change.
