# Vault renders

The vault door, winder cells, watch heads, drawers and quilted lining are
photoreal renders made with Blender (Cycles), not photos or stock art. Every
model is built in code in `tools/vault-renders/render.py`, so there is nothing
to license and every part can be regenerated or restyled.

| File (`assets/images/vault/`) | What it is |
| --- | --- |
| `frame.png` | Steel door jamb set in a dark wall, with a round opening. Spans 3.0 door units. |
| `door.png` | Round navy door with the steel rim, bolt heads and the logo plate. Spans 2.1 units. |
| `bolts.png` | The locking bolts that show in the gap; they retract when the vault opens. Spans 2.1 units. |
| `wheel.png` | Chrome spoked handle; it turns before the door swings. Spans 0.94 units, centred 0.19 units below the door centre. |
| `winder.png` | One leather winder cell with its chrome ring and suede cushion. |
| `watch-*.png` | Generic watch heads (no brand) used until a member adds a photo. |
| `case.png` | The same case with an empty dial opening, laid over a member's own dial photo. |
| `drawer.png`, `pull.png` | Lacquered mahogany drawer front and its steel pull. |
| `quilt.png` | Seamless tile of quilted black leather (two diamonds across). |

## Regenerating

```bash
python3 -m venv blend && ./blend/bin/pip install bpy==5.3.1 pillow
cd tools/vault-renders
../../blend/bin/python render.py all      # or one part: door, wheel, watch-navy, ...
python3 finalize.py                        # vignette, soft shadows, final sizes
```

Add `preview` after the part names for a fast, low-resolution pass.
Brand colours (navy paint, mahogany, matte black) are set near the top of each
part's function.
