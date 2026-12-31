#!/usr/bin/env python3
"""Rebuild 610 (residential) and 611 (motor) panel assemblies from existing industrial_store models."""

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "industrial_store"


def load_sculta(folder: str, filename: str | None = None) -> str:
    d = STORE / folder
    if filename is None:
        files = list(d.glob("*.sculta"))
        if not files:
            raise FileNotFoundError(f"No .sculta file in {d}")
        path = files[0]
    else:
        path = d / filename
    return path.read_text(encoding="utf-8")


def parse_parts(src: str) -> list[tuple[str, str]]:
    """Parse top-level `name = expr` blocks from a .sculta file (ignoring units())."""
    parts: list[tuple[str, str]] = []
    cur_name = None
    cur_lines: list[str] = []
    assign_re = re.compile(r"^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$")

    for raw in src.splitlines():
        line = raw.rstrip()
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if stripped.startswith("units("):
            continue
        m = assign_re.match(line)
        if m:
            if cur_name is not None:
                parts.append((cur_name, "\n".join(cur_lines)))
            cur_name = m.group(1)
            cur_lines = [m.group(2)]
        else:
            if cur_name is not None:
                cur_lines.append(line)
    if cur_name is not None:
        parts.append((cur_name, "\n".join(cur_lines)))
    return parts


def emit_instance(
    lines: list[str],
    prefix: str,
    folder: str,
    move: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: tuple[float, float, float] | None = None,
    only_parts: set[str] | None = None,
    skip_parts: set[str] | None = None,
) -> None:
    src = load_sculta(folder)
    parts = parse_parts(src)
    local_names = {n for n, _ in parts}
    # Sort longest first so shorter names don't partially replace longer names
    local_re = re.compile(r"\b(" + "|".join(re.escape(n) for n in sorted(local_names, key=len, reverse=True)) + r")\b") if local_names else None
    dx, dy, dz = move
    lines.append(f"# --- {prefix} from {folder} ---")
    for name, expr in parts:
        if only_parts is not None and name not in only_parts:
            continue
        if skip_parts is not None and name in skip_parts:
            continue
        out_name = f"_{prefix}_{name}" if name.startswith("_") else f"{prefix}_{name}"
        if local_re is not None:
            expr = local_re.sub(
                lambda m: f"_{prefix}_{m.group(1)}" if m.group(1).startswith("_") else f"{prefix}_{m.group(1)}",
                expr,
            )
        tx = ""
        if rot is not None:
            rx, ry, rz = rot
            tx += f" | rot({rx:g}, {ry:g}, {rz:g})"
        if dx != 0 or dy != 0 or dz != 0:
            tx += f" | move({dx:g}, {dy:g}, {dz:g})"
        # Insert transform before the final `| mat(...)` if present so material is preserved cleanly
        mat_idx = expr.rfind("| mat(")
        if mat_idx != -1:
            body = expr[:mat_idx].rstrip()
            mat = expr[mat_idx:]
            lines.append(f"{out_name} = {body}{tx}\n  {mat}")
        else:
            lines.append(f"{out_name} = {expr}{tx}")


def build_610() -> str:
    lines = ['units("mm")']
    # Enclosure: 394_panel_enclosure_500x600 (centered X=0, back near Y=-110, open front +Y, door open 105 deg)
    # Wait: the DIN rail inside 394 is at y=-98, z=330, and component front faces point toward -Y.
    # Let's mount components facing -Y (front of panel rotated to -Y by using 394's cabinet rotated 180° around Z).
    # When rotated 180° around Z:
    # - cabinet back moves to Y=+110 (inside back at ~105), open front faces -Y!
    # - door opens to the front (-Y)!
    emit_instance(lines, "enc", "394_panel_enclosure_500x600", move=(0, 0, 0), rot=(0, 0, 180), skip_parts={"din_rail"})

    # Mounting plate / backplate (seated flush inside back wall y=105)
    emit_instance(lines, "plate", "571_panel_mounting_plate_400x500", move=(0, 74, 300), rot=(90, 0, 0))

    # Three DIN rails (360mm segment from library)
    for tag, z in [("top", 470), ("mid", 300), ("low", 145)]:
        emit_instance(lines, f"rail_{tag}", "884_grid_din_rail_segment_l360_n4", move=(0, 88, z))

    # Top row (z=470 -> bottom of ~86mm devices at z=427): main switch (2P MCB), RCCB 2P40, SPD 1P, Energy meter 1phase
    emit_instance(lines, "main_sw", "337_elec_mcb_breaker_2p_c32", move=(-140, 56, 427))
    emit_instance(lines, "rccb", "430_panel_rccb_2p40", move=(-85, 56, 427))
    emit_instance(lines, "spd", "427_panel_spd_1p", move=(-35, 56, 427))
    emit_instance(lines, "meter", "448_panel_energy_meter_1phase", move=(85, 56, 427))

    # Middle row (z=300 -> bottom at z=257): 8x 1P MCB C32
    for i in range(8):
        x = -126 + i * 20
        emit_instance(lines, f"mcb_{i}", "336_elec_mcb_breaker_1p_c32", move=(x, 56, 257))

    # Lower row (z=145 -> bottom at z=120): 10x terminal blocks
    for i in range(10):
        x = -90 + i * 16
        emit_instance(lines, f"term_{i}", "340_elec_terminal_block_2p5", move=(x, 64, 120))

    # Neutral/Earth bar centered on the bottom floor of the enclosure (fits cleanly inside 500mm width)
    emit_instance(lines, "n_bar", "417_panel_neutral_earth_bar_12way", move=(0, 10, 5))

    # Wire ducts (short horizontal runs)
    emit_instance(lines, "duct_top", "382_elec_wire_duct_25x40x300", move=(0, 70, 540))
    emit_instance(lines, "duct_mid", "382_elec_wire_duct_25x40x300", move=(0, 70, 380))

    # Simple missing parts: main feeding wires
    lines.append("# --- wires (no standalone model in library) ---")
    lines.append('wire_brown = cyl(4.0, 280, segs=16, axis=x, at=(0, 62, 48)) | mat("wire_brown", color=(0.36,0.19,0.07), metallic=0.0, roughness=0.50)')
    lines.append('wire_blue = cyl(4.0, 280, segs=16, axis=x, at=(0, 62, 36)) | mat("blue_plastic", color=(0.12,0.37,0.66), metallic=0.0, roughness=0.45)')
    lines.append('wire_earth = cyl(4.0, 280, segs=16, axis=x, at=(0, 62, 24)) | mat("wire_pe", color=(0.55,0.68,0.12), metallic=0.0, roughness=0.48)')

    return "\n".join(lines) + "\n"


def build_611() -> str:
    lines = ['units("mm")']
    # Enclosure: 395_panel_enclosure_800x1000 (rotated 180° around Z so open front faces -Y)
    emit_instance(lines, "enc", "395_panel_enclosure_800x1000", move=(0, 0, 0), rot=(0, 0, 180), skip_parts={"din_rail"})

    # Mounting plate (seated flush inside back wall y=145)
    emit_instance(lines, "plate", "572_panel_mounting_plate_600x800", move=(0, 114, 500), rot=(90, 0, 0))

    # Three DIN rails (528mm segment from library)
    for tag, z in [("top", 780), ("mid", 520), ("low", 240)]:
        emit_instance(lines, f"rail_{tag}", "893_grid_din_rail_segment_l528_n5", move=(0, 120, z))

    # Top row: MCCB 100A, VFD 0.75kW, Contactor 9A, Thermal Overload, SMPS 24V 5A
    emit_instance(lines, "mccb", "439_panel_mccb_100a", move=(-210, 68, 710))
    emit_instance(lines, "vfd", "519_panel_vfd_drive_0p75kw", move=(-60, 68, 690))
    emit_instance(lines, "contactor", "432_panel_contactor_9a", move=(85, 68, 730))
    emit_instance(lines, "overload", "435_panel_thermal_overload_9_13a", move=(155, 68, 730))
    emit_instance(lines, "smps", "446_panel_power_supply_24v5a", move=(235, 68, 725))

    # Middle row: 4x plugin relays + transformer + custom reactor (missing from library)
    for i in range(4):
        x = -210 + i * 52
        emit_instance(lines, f"relay_{i}", "542_panel_plugin_relay_8pin", move=(x, 82, 480))
    emit_instance(lines, "transformer", "604_panel_voltage_transformer_std", move=(175, 72, 470))

    lines.append("# --- reactor (no standalone model in library) ---")
    lines.append('reactor_body = box(82, 70, 100, at=(45, 82, 520)) | mat("dark_grey", color=(0.30,0.32,0.34), metallic=0.0, roughness=0.50)')
    lines.append('reactor_coil = box(50, 12, 32, at=(45, 42, 520)) | mat("copper", color=(0.79,0.47,0.30), metallic=0.90, roughness=0.28)')

    # Lower row: 12x terminal blocks
    for i in range(12):
        x = -176 + i * 28
        emit_instance(lines, f"term_{i}", "340_elec_terminal_block_2p5", move=(x, 96, 215))

    # Neutral/Earth bar
    emit_instance(lines, "n_bar", "418_panel_neutral_earth_bar_24way", move=(-100, 102, 130))
    emit_instance(lines, "e_bar", "418_panel_neutral_earth_bar_24way", move=(100, 102, 130))

    # Wire ducts
    emit_instance(lines, "duct_top", "380_elec_wire_duct_40x40x500", move=(0, 98, 635))
    emit_instance(lines, "duct_mid", "380_elec_wire_duct_40x40x500", move=(0, 98, 355))

    # Simple missing parts: wires
    lines.append("# --- wires (no standalone model in library) ---")
    lines.append('wire_brown = cyl(4.5, 420, segs=16, axis=x, at=(0, 80, 96)) | mat("wire_brown", color=(0.36,0.19,0.07), metallic=0.0, roughness=0.50)')
    lines.append('wire_black = cyl(4.5, 420, segs=16, axis=x, at=(0, 80, 82)) | mat("black_plastic", color=(0.20,0.21,0.23), metallic=0.0, roughness=0.48)')
    lines.append('wire_blue = cyl(4.5, 420, segs=16, axis=x, at=(0, 80, 68)) | mat("blue_plastic", color=(0.12,0.37,0.66), metallic=0.0, roughness=0.45)')
    lines.append('wire_earth = cyl(4.5, 420, segs=16, axis=x, at=(0, 80, 54)) | mat("wire_pe", color=(0.55,0.68,0.12), metallic=0.0, roughness=0.48)')

    return "\n".join(lines) + "\n"


def main() -> None:
    out610 = STORE / "610_panel_assembled_kit_residential" / "panel_assembled_kit_residential.sculta"
    out611 = STORE / "611_panel_assembled_kit_motor" / "panel_assembled_kit_motor.sculta"
    out610.write_text(build_610(), encoding="utf-8")
    out611.write_text(build_611(), encoding="utf-8")
    print(f"Wrote {out610} ({out610.stat().st_size} bytes)")
    print(f"Wrote {out611} ({out611.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
