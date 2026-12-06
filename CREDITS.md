# 3D Asset & Model Credits

This document tracks third-party models, character assets, animations, and textures used in the 3D World portfolio, along with attribution and licensing compliance.

---

## Likeness & Privacy Policy
> [!IMPORTANT]
> **LIKENESS & SOURCE MATERIAL POLICY**:
> In accordance with project policy, **no personal photographs, facial scans, biometric reference photos, or source portraits** used to generate, calibrate, or texture 3D models may be stored, committed, or distributed anywhere in this repository. All models must be provided as compiled, optimized 3D geometry (`.glb`) with non-sensitive procedural or stylized textures.

---

## Character Models

### MetaPerson Player Character Model
- **File**: `public/models/character.glb`
- **Model Source**: MetaPerson / Avatar SDK (free export)
- **Author**: itSeez3D / Avatar SDK
- **Licence**: Non-commercial use
- **Animations**: Mixamo (Adobe), royalty-free locomotion clips (`idle`, `jog`)
- **Description**: MetaPerson realistic humanoid avatar optimized with Meshopt to 24,119 triangles, 2.60 MB, 1.75m target height, with embedded retargeted Mixamo idle and jog animation clips.

---

## Central Block Street Props (Poly Haven, CC0)

All Poly Haven assets are released under **CC0 1.0** (public domain, no attribution required; listed here per project policy). Sources are downloaded at 1K and optimized by `scripts/build-city-props.mjs` (meshoptimizer simplification, meshopt compression, WebP textures at 512 px). Source files are not committed.

### Modular Street Seating (bench)
- **File**: `public/models/city/bench.glb`
- **Model Source**: https://polyhaven.com/a/modular_street_seating
- **Licence**: CC0 1.0
- **Notes**: One standalone bench assembled from the modular kit, length scaled to 75%; 25,156 → 3,688 triangles, 268 KB.

### Concrete Road Barrier
- **File**: `public/models/city/barrier.glb`
- **Model Source**: https://polyhaven.com/a/concrete_road_barrier
- **Licence**: CC0 1.0
- **Notes**: Photoscan simplified 60,928 → 1,824 triangles (detail carried by the normal map), 120 KB.

### Brushed Concrete (texture set)
- **File**: `public/textures/city/brushed_concrete_{diff,nor,arm}.webp`
- **Source**: https://polyhaven.com/a/brushed_concrete
- **Licence**: CC0 1.0
- **Notes**: Used on the code-built concrete planters.

### Metal Plate (texture set)
- **File**: `public/textures/city/metal_plate_{diff,nor,arm}.webp`
- **Source**: https://polyhaven.com/a/metal_plate
- **Licence**: CC0 1.0
- **Notes**: Normal / roughness / AO used on the code-built lamp poles and bins (painted-steel colour set in code).

### Building Facades (texture sets)
- **Files**: `public/textures/city/{rectangular_facade_tiles_02,concrete_wall_004,concrete_tile_facade}_{diff,nor,arm}.webp`
- **Sources**: https://polyhaven.com/a/rectangular_facade_tiles_02, https://polyhaven.com/a/concrete_wall_004, https://polyhaven.com/a/concrete_tile_facade
- **Licence**: CC0 1.0
- **Notes**: One set per building variant, tiled at real-world scale; windows are drawn in the facade shader (`components/world/citySurfaces.tsx`). Colour maps 1024 px, normal/ARM 512 px.

### Road & Paving (texture sets)
- **Files**: `public/textures/city/{asphalt_04,rectangular_paving}_{diff,nor,arm}.webp`
- **Sources**: https://polyhaven.com/a/asphalt_04, https://polyhaven.com/a/rectangular_paving
- **Licence**: CC0 1.0
- **Notes**: Avenue and cross-street asphalt; sidewalk and plaza paving. Curbs reuse Brushed Concrete.

### Street Trees (ambientCG, CC0)
- **Files**: `public/textures/city/tree_leaves.webp`, `public/textures/city/tree_bark_{diff,nor,arm}.webp`
- **Sources**: https://ambientcg.com/view?id=LeafSet024 (photographed leaves), https://ambientcg.com/view?id=Bark004 (bark)
- **Licence**: CC0 1.0 (ambientCG)
- **Notes**: `scripts/build-city-trees.mjs` segments the individual leaves from the LeafSet024 atlas and composites a seeded leaf-cluster card (512 px RGBA). Trees are built in code (`components/world/cityProps.tsx`): tapered trunk + branches and ~95 alpha-cutout crown cards, 3 shared shape variants.

### Potsdamer Platz (HDRI)
- **File**: `public/hdri/potsdamer_platz_1k.hdr`
- **Source**: https://polyhaven.com/a/potsdamer_platz
- **Licence**: CC0 1.0
- **Notes**: Lighting-only reflection map on the street-prop materials; never shown as the sky or scene background.

---

## Pre-Launch Compliance Checklist
- [ ] Review the MetaPerson licence before publishing.
- [ ] Confirm no raw personal reference photos or biometric face scans are committed.
- [ ] Verify non-commercial attribution and usage terms.

---

## Model Entry Template (For New 3D Assets)
When placing any new `.glb` or `.gltf` asset in the `public/` directory, an entry must be created below before running `npm run build` or `npm run check:character`:

```markdown
### [Asset Name]
- **File**: `public/models/[filename].glb`
- **Model Source**: [URL or Source Provider]
- **Author**: [Creator Name / Handle]
- **Licence**: [Licence Name, e.g. CC0, CC-BY 4.0, MIT, Custom]
- **Notes**: [Brief description, triangle count, usage context]
```
