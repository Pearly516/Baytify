# Baytify — Milestone 1 (redesigned)

A responsive React + Vite furniture marketplace and room-design prototype.

## Start the app

Requires Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the localhost URL printed by Vite (usually http://localhost:5173). Do not double-click index.html.

Build: `npm run build` · Preview: `npm run preview`.

## Pages and routes

- `/` Home, featured products, brands
- `/shop` Shop by Brand, filters and sample catalog (`?brand=noura` etc.)
- `/planner` Scaled 2D room planner, drag/drop, rotate, remove, EGP budget
- `/premium` Camera or uploaded photo + manual overlays or automatic suggested layouts
- `/plans` Free and proposed Premium plans (EGP 199/month illustrative)

## Reusable components

`ProductCard`, `FurnitureShape` plus reusable brand tiles, navigation and other view structures. React state controls forms, filters, drag/drop, and status messages.

## Data and limitations — important

**All four brands (Noura Living, Oak & Olive, Casa Cairo, Atelier Nine) are fictional. All 16 products, names, sizes and prices are fictional demonstration records.** Photos use illustrative Unsplash images served over the internet; they do not depict the exact listed fictional product. An internet connection is required for photographs to load. No retailer endorsement or live prices are implied.

**2D planner:** furniture has proportional width/depth footprints, stylized top-down illustrations, drag/rotate/delete and a budget summary. No collision detection, door/window geometry, perspective or exact manufacturer rendering.

**Premium:** camera access uses browser `getUserMedia` (requires user permission and HTTPS or localhost). Photo mode accepts images under 10 MB. Both modes let users drag/resize/rotate illustrated furniture overlays. Auto-design is deterministic rule-based selection and editable overlay placement; **not an actual AI model**. It does not map room geometry, preserve perspective, track the camera, understand depth, or perform true AR. No photo/video is uploaded to a server. No video recording occurs. The camera stops when switching away or leaving the page.

**Subscription:** EGP 199/month is a hypothetical business-model assumption. No payment system, authentication or database exists yet. Local state resets on refresh. Backend integration is deferred to Milestone 2.

## Acceptance checklist

1. Navigate Home → Shop → choose brand → select `Plan it` → Room Planner.
2. Enter 4m × 5m and create room. Invalid values outside 2–15m show an error.
3. Add, drag, rotate, remove products; verify EGP budget updates.
4. In Premium Studio upload a photo; add furniture, drag and resize; use auto-design with a valid budget.
5. Test camera on localhost, allow camera permission, stop camera when done. Some desktops have no camera.
6. Inspect at 375px, 768px and 1440px widths; take screenshots for submission.

## Main database entities planned

Store, FurnitureProduct, User, RoomDesign, DesignItem. No live backend in Milestone 1.

## Team members

Names, student IDs and responsibilities: TO BE PROVIDED.

## Logo placement
The simple Baytify. wordmark remains in the top-left navigation bar. The original illustrated Baytify logo is displayed in the large homepage hero image area, matching the initial version.
