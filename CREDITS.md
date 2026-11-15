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
