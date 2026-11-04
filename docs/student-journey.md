# Student journey implementation and verification

## Run and try the flow

1. Stop the existing backend with Ctrl+C, then run `npm.cmd run dev` from the
   repository root. This update requires a backend restart.
2. Register or sign in as a student. New development accounts/bookings now persist
   in `Backend/data/unishut.mv.db` with the root launcher. MySQL remains available.
   An earlier in-memory database cannot be recovered after that old server stops.
3. An administrator must create routes, buses, assign a driver, and schedule future
   trips using the existing management APIs. For an otherwise empty development
   schedule, startup supplies labelled examples as described below. No fake boarding
   records are inserted.
4. Open Routes. Search a route, stop, or shuttle, filter Morning/Afternoon/Evening,
   or use the availability filter. Choose Reserve.
5. Select an actual seat. The server holds that seat for 5 minutes. Other students
   see it occupied. Confirm to obtain a pass; a full bus offers Join Waiting List.
6. Open My Passes. Held seats can be confirmed; waitlisted students see FIFO position.
   When a seat opens, the earliest waiter receives an offer with 60 seconds to
   confirm. Unclaimed offers release automatically to the next waiter.
7. Open the pass. It shows a generic animated ID-card frame and “Punch your ID card”.
   The animation contains no portrait, student name or copied personal ID details.
   View Boarding Queue opens the informational confirmed boarding-order screen.
   Save to Phone downloads an SVG pass; Share shares an authenticated page link.
8. Sign in as the assigned driver and open Assigned Trip. Open Boarding, then type
   the student ID from the physical card in ID Punch. A keyboard-emulating card
   reader can fill the same input. Real NFC/RFID hardware protocol is not configured.
   The assigned driver/admin confirms the punch; students cannot self-board.
9. The student's page polls the server and changes to Boarding Status. Duplicate
   punches and non-confirmed cards are rejected. Start Trip and Complete Trip are
   available to the assigned driver.
10. Driver GPS sharing is optional and explicitly requests browser location permission.
    Tracking shows real reported coordinates and speed. The styled route diagram is
    a **schematic**, not a geographic map; the actual coordinate has an optional
    OpenStreetMap link. Stop arrival/passed times and ETA are not fabricated when
    upstream stop coordinates or arrival events are missing.
11. A confirmed passenger may enable a boarding-open notification in Tracking.
    Backend notifications appear in the Notifications screen; this is an in-app
    alert, not a background push/SMS service or an inferred GPS arrival alert.
12. A boarded student can optionally share their location while the status screen
    stays open. Only the assigned driver/admin can request fresh consenting rider
    positions. Turning it off, leaving the screen, or completing the trip stops
    sharing; stored passenger coordinates clear when consent/trip state ends.
    Passenger positions are kept separate from the authoritative driver GPS feed.

## Booking rules

- A database write lock on the trip serializes seat allocation, including an empty bus.
- HELD and OFFERED seats count against capacity alongside CONFIRMED and BOARDED.
- FIFO offer order is issued time then reservation ID. Queue positions normalize.
- Hold and offer deadlines are stored on the server; a 5-second worker releases them.
- Confirmed cancellation closes 3 minutes before departure. Held/standby entries
  may be released. Boarded reservations cannot be cancelled by students.
- New bookings close at departure. Unconfirmed holds/offers/waitlist entries are
  released when the trip starts or ends. A cancelled reservation can be rebooked.
- Reservations, pass details, alert settings and sharing updates require the owner.
- Physical boarding requires an active CONFIRMED reservation and the assigned
  driver/admin while the trip is BOARDING or IN_PROGRESS.
- Local database files (including submitted ID photos) are ignored by Git.

## New API

| Method | Path under `/api` | Purpose |
| --- | --- | --- |
| GET | `/journeys/seats/{tripId}` | Occupied seats and current student's reservation |
| POST | `/journeys/hold` | `{tripId, seat}`; select/hold or join a full bus's queue |
| POST | `/journeys/{id}/confirm` | Confirm own hold/offer before expiry |
| GET | `/journeys/{id}` | Private journey, queue, bus, route and latest GPS |
| DELETE | `/journeys/{id}` | Cancel own eligible reservation |
| PATCH | `/journeys/{id}/alerts` | `{enabled}` in-app boarding alert |
| PATCH | `/journeys/{id}/sharing` | `{enabled}` boarded passenger location consent |
| POST | `/journeys/{id}/location` | Consenting boarded passenger coordinate |
| POST | `/journeys/id-punch` | Assigned driver/admin `{tripId, studentId}` |
| PATCH | `/journeys/trips/{id}/state` | Assigned driver/admin `{status}` |
| POST | `/journeys/trips/{id}/gps` | Assigned driver/admin coordinate and speed |
| GET | `/journeys/trips/{id}/passenger-locations` | Fresh consenting rider positions for assigned driver/admin |

The earlier reservation endpoints remain compatible with authorization and seat
holds. Legacy QR references remain supported for existing operator integrations;
student boarding screens use ID cards.

## Checks

`npm.cmd run build` builds the frontend.
`mvn -f Backend/pom.xml test` runs auth and journey integration tests on isolated
in-memory databases, without GPS/frontend processes or the expiry scheduler.
Journey tests cover competing seat requests, expiry, FIFO offers, role/owner
access, physical boarding, cancellation deadlines, GPS, consent and notifications.

## Seeing the reference schedule cards locally

When `dev` is active and no future scheduled/boarding trips exist, startup now
adds five explicitly labelled development schedules for tomorrow (Dhanmondi,
Uttara, Mirpur 10, Notun Bazar and Motijheel). These are sample schedules, not
published university timetables. They use real booking/seat APIs; no passengers,
bookings, occupied seats or GPS reports are fabricated. Existing future schedules
and accounts are preserved. Disable this with `unishut.demo-data.enabled=false`.
Restart the backend once after this change, then refresh Routes.
