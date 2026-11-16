# 3D World Development & Data Rules

This file defines mandatory project rules for the Portfolio 3D World project. These rules apply to all current and future districts, features, data layers, and pages (including Tech Foundry, Green Valley, Comms Tower, Arcade, and Central Block).

---

## 1. MANDATORY DATA RULE (Standing Project Invariant)

> **DATA RULE**: All content in this district comes from the shared content modules (`lib/content`). No content literals in components, no hard-coded counts or positions tied to specific entries. Layouts are generated from the data and adapt to 0, 1, and 30 entries. New entries must appear in 3D without code changes. `npm run check:content` must pass.

### Concrete Enforcement Guidelines:
1. **Zero Content Literals in 3D Components**:
   - Never hardcode personal copy, job titles, metrics, project descriptions, company names, or bio summaries inside `.tsx` components.
   - All professional facts, career milestones, contact details, and skill sets must import from [`lib/content`](file:///g:/Development/Portfolio/lib/content/index.ts).
2. **Procedural & Data-Driven Layout Generation**:
   - Never bind fixed positions, array indices, or hardcoded coordinates to specific content entries (e.g. do not hardcode 3 pod coordinates for 3 specific jobs).
   - All spatial arrangements (pedestals, pods, kiosks, displays, rings, cards) must be algorithmically computed from the data array length (e.g. radial arc distribution, procedural spacing along paths or perimeters).
3. **Cardinality Robustness (0, 1, and 30 Entries)**:
   - **0 Entries**: Must render cleanly without runtime errors or broken geometries (clean empty state or dormant layout).
   - **1 Entry**: Must anchor/center symmetrically without division-by-zero errors in angular math.
   - **30 Entries**: Must distribute cleanly without overlapping meshes, performance degradation, or clipping through world boundary walls (e.g. clamped radius, pagination, or dynamic multi-tier placement).
4. **Zero-Code Addition of New Content**:
   - Adding, editing, or deleting an entry in `lib/content` must immediately reflect in the 3D world scene without requiring any component code modifications.
5. **Continuous Validation**:
   - `npm run check:content` must pass with 100% success before any review or completion.
   - `npm run build` must compile with 0 TypeScript and ESLint errors.

---

## 2. World District Architecture & Visual Consistency
1. **Light Budget**:
   - Strict light budget per district: exactly **1 shadow-casting directional light** (Sun/Moon) and **at most 3 active point lights** (managed via `DynamicWorldLighting.tsx`).
2. **District Pattern Checklist**:
   - Arrival pad with `ArrivalLightBeam.tsx` at the district's canonical `arrivalPoint`.
   - `TravelKiosk.tsx` for transit map navigation.
   - Return `PortalGate.tsx` leading back to `city` (Central Block).
   - Continuous Rapier physics colliders enclosing the perimeter (zero void falls, zero horizon gaps).
   - Locked fixed palette for in-world windows ensuring $\ge$ 7:1 contrast in both noon and midnight lighting.
   - Watchdog timer (4s) and Esc safety net recovering any scripted or stuck states back to free play.
