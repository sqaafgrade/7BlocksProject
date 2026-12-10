# Problem Statement Alignment — AgriShare Local

## 1. Problem Definition
Small and medium-sized farmers need seasonal machinery (tractors, harvesters, seed drills, water pumps, rotavators, sprayers) for only a few days at a time, while local owners often have idle machinery. **AgriShare Local** makes it simple to discover nearby equipment, inspect availability calendars, compare prices and conditions, request bookings without double-booking conflicts, and unlock verified owner contact details only after acceptance.

## 2. Feature to Requirement Mapping

### §1.1 Equipment Listings (Owner Portal)
* **Challenge:** Owners need to publish equipment type, condition, price, availability dates, blocked maintenance dates, and service area.
* **Alignment:** `OwnerListingForm.tsx` and `OwnerPortalWorkspace.tsx` let owners publish new machinery or edit existing listings with instant persistence.

### §1.2 Local Discovery & Map Distance
* **Challenge:** Farmers need to find nearby machinery by type, location, and distance within a few steps.
* **Alignment:** `DiscoveryFilters.tsx`, `geoDistance.ts`, `pricingAndMatch.ts`, and `LocalAreaMap.tsx` filter and rank machinery by Haversine distance, availability, and rating.

### §1.3 Availability Calendar & Conflict Alternatives
* **Challenge:** Prevent obvious double-booking conflicts and handle unavailable equipment clearly.
* **Alignment:** `dateAvailability.ts` and `AvailabilityCalendar.tsx` block owner-held and accepted dates, while `AlternativeSuggestions.tsx` recommends nearby available alternatives.

### §1.4 Rental Request Lifecycle & Trust Privacy Gate
* **Challenge:** Farmers send requests with dates and intended use; owner contact details must remain protected until accepted; trust indicators and post-rental reviews build confidence.
* **Alignment:** `BookingRequestForm.tsx`, `RequestsWorkspace.tsx`, `RequestCard.tsx`, and `trustScore.ts` manage `pending` / `accepted` / `declined` / `completed` statuses, enforce `canRevealOwnerContact()`, display verification badges, and support post-rental reviews and abuse reporting.
