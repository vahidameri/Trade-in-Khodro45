#!/usr/bin/env python3
"""
Script 2 of 4 — Membership Functions + Rule Base + Mamdani FIS + Rule Viewer
REQUIRES: ahp_weights.pkl (from Script 1)
OUTPUT:   fis_engine.pkl + A5, A6, A7 figures (dpi=300)
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import skfuzzy as fuzz
import pickle

# ═══════════════════════════════════════════════════════════════
# LOAD FROM SCRIPT 1
# ═══════════════════════════════════════════════════════════════
with open('ahp_weights.pkl', 'rb') as f:
    ahp = pickle.load(f)
W_ST = ahp['W_ST']
W_SG = ahp['W_SG']
W_OH = ahp['W_OH']
print(f"Loaded AHP weights: W_ST={W_ST:.4f}, W_SG={W_SG:.4f}, W_OH={W_OH:.4f}")

# ═══════════════════════════════════════════════════════════════
# CORE FUNCTIONS
# ═══════════════════════════════════════════════════════════════

def trimf_array(x, a, b, c):
    """Triangular MF over array x."""
    return np.maximum(0, np.minimum((x - a) / (b - a + 1e-30),
                                    (c - x) / (c - b + 1e-30)))


def trimf_point(val, a, b, c):
    """Triangular MF at a single crisp point."""
    if val <= a or val >= c:
        return 0.0
    elif val <= b:
        return (val - a) / (b - a + 1e-30)
    else:
        return (c - val) / (c - b + 1e-30)


def tfn_defuzz(tfn, method='weighted'):
    """
    'centroid' : (l+m+u)/3
    'weighted' : (l+2m+u)/4   <-- primary
    'mom'      : m
    """
    l, m, u = tfn
    if method == 'centroid':
        return (l + m + u) / 3.0
    elif method == 'weighted':
        return (l + 2 * m + u) / 4.0
    elif method == 'mom':
        return m
    else:
        raise ValueError(f"Unknown method: {method}")


def readiness_label(cog):
    """COG -> linguistic level."""
    if cog < 2:
        return 'VL'
    elif cog < 4:
        return 'L'
    elif cog < 6:
        return 'M'
    elif cog < 8:
        return 'H'
    else:
        return 'VH'


# ═══════════════════════════════════════════════════════════════
# MEMBERSHIP FUNCTIONS
# ═══════════════════════════════════════════════════════════════
X_UNIVERSE = np.linspace(0, 10, 1000)

INPUT_MF = {
    'L': (-2.0,  0.0,  5.0),
    'M': ( 2.5,  5.0,  7.5),
    'H': ( 5.0, 10.0, 12.0),
}

OUTPUT_MF = {
    'VL': (-2.0,  0.0,  2.5),
    'L':  ( 0.0,  2.5,  5.0),
    'M':  ( 2.5,  5.0,  7.5),
    'H':  ( 5.0,  7.5, 10.0),
    'VH': ( 7.5, 10.0, 12.0),
}

# ═══════════════════════════════════════════════════════════════
# RULE DATA (27 rules x 17 expert scores)
# ═══════════════════════════════════════════════════════════════
rules_raw = {
    'R1':  {'cond': ('L', 'L', 'L'), 'scores': [2,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1], 'weight': 0.94},
    'R2':  {'cond': ('L', 'L', 'M'), 'scores': [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1], 'weight': 1.00},
    'R3':  {'cond': ('L', 'L', 'H'), 'scores': [2,1,3,2,2,1,4,1,3,3,2,2,1,3,2,1,3], 'weight': 0.35},
    'R4':  {'cond': ('L', 'M', 'L'), 'scores': [1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1], 'weight': 1.00},
    'R5':  {'cond': ('L', 'M', 'M'), 'scores': [2,2,1,1,3,1,2,1,1,3,2,2,2,1,2,1,2], 'weight': 0.47},
    'R6':  {'cond': ('L', 'M', 'H'), 'scores': [2,2,2,2,2,2,3,1,2,2,3,2,3,2,2,2,3], 'weight': 0.71},
    'R7':  {'cond': ('L', 'H', 'L'), 'scores': [1,1,1,1,1,2,1,1,1,1,1,1,1,2,1,1,1], 'weight': 0.88},
    'R8':  {'cond': ('L', 'H', 'M'), 'scores': [1,3,2,1,2,3,2,1,1,2,3,1,3,3,1,3,2], 'weight': 0.35},
    'R9':  {'cond': ('L', 'H', 'H'), 'scores': [2,2,3,2,1,3,2,1,1,2,4,3,3,2,2,3,2], 'weight': 0.47},
    'R10': {'cond': ('M', 'L', 'L'), 'scores': [1,1,1,2,3,2,1,3,2,1,1,2,2,2,2,2,1], 'weight': 0.47},
    'R11': {'cond': ('M', 'L', 'M'), 'scores': [1,3,3,2,2,1,2,1,2,3,2,2,1,2,1,2,3], 'weight': 0.47},
    'R12': {'cond': ('M', 'L', 'H'), 'scores': [4,3,4,4,4,1,4,4,4,4,5,4,3,2,5,2,4], 'weight': 0.59},
    'R13': {'cond': ('M', 'M', 'L'), 'scores': [1,2,1,2,3,1,1,2,2,1,1,1,2,1,3,1,1], 'weight': 0.59},
    'R14': {'cond': ('M', 'M', 'M'), 'scores': [4,3,2,3,2,4,2,3,3,4,4,3,2,3,2,3,4], 'weight': 0.41},
    'R15': {'cond': ('M', 'M', 'H'), 'scores': [3,4,3,4,2,3,4,5,5,4,4,4,4,3,4,3,4], 'weight': 0.53},
    'R16': {'cond': ('M', 'H', 'L'), 'scores': [3,3,1,2,2,3,1,3,1,1,1,3,3,1,1,3,1], 'weight': 0.47},
    'R17': {'cond': ('M', 'H', 'M'), 'scores': [4,2,4,3,3,5,4,3,3,2,3,3,3,4,3,3,3], 'weight': 0.53},
    'R18': {'cond': ('M', 'H', 'H'), 'scores': [4,5,4,5,3,4,5,5,5,5,5,5,5,4,5,4,5], 'weight': 0.65},
    'R19': {'cond': ('H', 'L', 'L'), 'scores': [2,2,1,2,1,1,1,3,2,1,1,2,2,1,3,1,2], 'weight': 0.47},
    'R20': {'cond': ('H', 'L', 'M'), 'scores': [2,3,4,3,3,1,4,2,3,3,3,3,2,4,3,2,3], 'weight': 0.53},
    'R21': {'cond': ('H', 'L', 'H'), 'scores': [4,3,4,4,3,2,4,5,4,5,5,4,3,3,4,5,4], 'weight': 0.35},
    'R22': {'cond': ('H', 'M', 'L'), 'scores': [2,3,3,3,4,4,2,2,3,1,2,4,2,4,4,4,3], 'weight': 0.35},
    'R23': {'cond': ('H', 'M', 'M'), 'scores': [3,3,3,4,3,3,4,2,3,3,3,4,3,4,2,4,2], 'weight': 0.59},
    'R24': {'cond': ('H', 'M', 'H'), 'scores': [3,4,5,5,3,3,4,5,5,4,5,4,3,4,4,5,5], 'weight': 0.41},
    'R25': {'cond': ('H', 'H', 'L'), 'scores': [2,3,2,2,3,5,2,3,3,3,2,3,4,3,3,4,2], 'weight': 0.47},
    'R26': {'cond': ('H', 'H', 'M'), 'scores': [4,4,5,5,5,4,4,5,4,5,4,4,5,5,5,5,4], 'weight': 0.47},
    'R27': {'cond': ('H', 'H', 'H'), 'scores': [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5], 'weight': 1.00},
}

# ═══════════════════════════════════════════════════════════════
# RULE DERIVATION (scores -> TFN -> output set)
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("RULE DERIVATION — Scores to TFN to Output Set")
print("=" * 80)

rules_list = []

print(f"\n{'Rule':>4s} | {'IF S.T':^6s} | {'IF S.G':^6s} | {'IF O.H':^6s} | "
      f"{'THEN':^4s} | {'Weight':^6s} | {'Centroid':^8s} | {'AvgScore':^8s}")
print("-" * 80)

for rule_id in sorted(rules_raw.keys(), key=lambda x: int(x[1:])):
    rd = rules_raw[rule_id]
    scores = rd['scores']
    cond = rd['cond']
    weight = rd['weight']

    s_min = min(scores)
    s_mean = np.mean(scores)
    s_max = max(scores)

    # Map [1,5] -> [0,10]
    l = (s_min - 1) / 4.0 * 10.0
    m = (s_mean - 1) / 4.0 * 10.0
    u = (s_max - 1) / 4.0 * 10.0

    score_tfn = (l, m, u)
    centroid = (l + m + u) / 3.0

    # Determine output set from centroid
    if centroid < 2:
        output_set = 'VL'
    elif centroid < 4:
        output_set = 'L'
    elif centroid < 6:
        output_set = 'M'
    elif centroid < 8:
        output_set = 'H'
    else:
        output_set = 'VH'

    rule_dict = {
        'id': rule_id,
        'ST': cond[0],
        'SG': cond[1],
        'OH': cond[2],
        'output_set': output_set,
        'weight': weight,
        'score_tfn': score_tfn,
        'centroid': centroid,
        'avg_score': s_mean,
    }
    rules_list.append(rule_dict)

    print(f"{rule_id:>4s} |   {cond[0]:^4s} |   {cond[1]:^4s} |   {cond[2]:^4s} | "
          f" {output_set:^4s} |  {weight:.2f}  | {centroid:7.3f}  | {s_mean:7.3f}")

# Count output set distribution
set_counts = {}
for r in rules_list:
    s = r['output_set']
    set_counts[s] = set_counts.get(s, 0) + 1

print(f"\nOutput set distribution: {set_counts}")

# ═══════════════════════════════════════════════════════════════
# MAMDANI FIS ENGINE
# ═══════════════════════════════════════════════════════════════

def mamdani_fis(st_val, sg_val, oh_val):
    """
    Mamdani FIS:
      AND         = min
      Implication = min-clip
      Aggregation = max
      Defuzz      = COG via skfuzzy.defuzz

    wfiring = min(mu_ST, mu_SG, mu_OH) * rule['weight']
    Apply weight BEFORE clipping the output MF.

    Returns: (cog, aggregated_array, active_rules_list)
    """
    aggregated = np.zeros_like(X_UNIVERSE)
    active_rules = []

    for rule in rules_list:
        # Fuzzify inputs
        mu_st = trimf_point(st_val, *INPUT_MF[rule['ST']])
        mu_sg = trimf_point(sg_val, *INPUT_MF[rule['SG']])
        mu_oh = trimf_point(oh_val, *INPUT_MF[rule['OH']])

        # AND = min
        firing = min(mu_st, mu_sg, mu_oh)

        if firing <= 0:
            continue

        # Apply weight BEFORE clipping
        wfiring = firing * rule['weight']

        if wfiring <= 0:
            continue

        # Clip output MF
        out_params = OUTPUT_MF[rule['output_set']]
        out_mf = trimf_array(X_UNIVERSE, *out_params)
        clipped = np.minimum(out_mf, wfiring)

        # Aggregate (max)
        aggregated = np.maximum(aggregated, clipped)

        active_rules.append({
            'rule': rule,
            'mu_st': mu_st,
            'mu_sg': mu_sg,
            'mu_oh': mu_oh,
            'firing': firing,
            'wfiring': wfiring,
        })

    # Defuzzify
    if np.sum(aggregated) == 0:
        cog = 0.0
    else:
        cog = fuzz.defuzz(X_UNIVERSE, aggregated, 'centroid')

    return cog, aggregated, active_rules


# ═══════════════════════════════════════════════════════════════
# SAMPLE EVALUATION
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("SAMPLE EVALUATION — Input: (5.0, 5.0, 5.0)")
print("=" * 80)

cog_sample, agg_sample, active_sample = mamdani_fis(5.0, 5.0, 5.0)
level_sample = readiness_label(cog_sample)

print(f"\n  Active rules: {len(active_sample)}/27")
for ar in active_sample:
    r = ar['rule']
    print(f"    {r['id']:>4s}: IF {r['ST']}&{r['SG']}&{r['OH']} -> {r['output_set']:>2s} | "
          f"mu=({ar['mu_st']:.3f},{ar['mu_sg']:.3f},{ar['mu_oh']:.3f}) "
          f"firing={ar['firing']:.3f} w={r['weight']:.2f} wfiring={ar['wfiring']:.3f}")
print(f"\n  COG = {cog_sample:.3f}  ->  Level: {level_sample}")

# ═══════════════════════════════════════════════════════════════
# FIGURES
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("Generating Figures ...")
print("=" * 80)

# Color palettes
input_colors = {'L': '#2196F3', 'M': '#FF9800', 'H': '#4CAF50'}
output_colors = {'VL': '#C62828', 'L': '#EF6C00', 'M': '#F9A825',
                 'H': '#558B2F', 'VH': '#1B5E20'}

# --- A5: Membership Functions (2x2) ---
fig, axes = plt.subplots(2, 2, figsize=(16, 10))

input_names = ['S.T', 'S.G', 'O.H']
for idx, (ax, name) in enumerate(zip([axes[0, 0], axes[0, 1], axes[1, 0]], input_names)):
    for lvl, params in INPUT_MF.items():
        mf = trimf_array(X_UNIVERSE, *params)
        ax.plot(X_UNIVERSE, mf, label=lvl, color=input_colors[lvl], linewidth=2)
        ax.fill_between(X_UNIVERSE, mf, alpha=0.15, color=input_colors[lvl])
    # Crossover points
    for x_co in [2.5, 5.0, 7.5]:
        if 0 <= x_co <= 10:
            ax.axvline(x_co, color='gray', linestyle=':', alpha=0.4, linewidth=0.8)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 1.1)
    ax.set_title(f'{name} — Input MFs', fontsize=13, fontweight='bold')
    ax.set_xlabel('Value')
    ax.set_ylabel('Membership')
    ax.legend(fontsize=10)
    ax.grid(alpha=0.3)

# Output MFs
ax = axes[1, 1]
for lvl, params in OUTPUT_MF.items():
    mf = trimf_array(X_UNIVERSE, *params)
    ax.plot(X_UNIVERSE, mf, label=lvl, color=output_colors[lvl], linewidth=2)
    ax.fill_between(X_UNIVERSE, mf, alpha=0.15, color=output_colors[lvl])
ax.set_xlim(0, 10)
ax.set_ylim(0, 1.1)
ax.set_title('Output — Readiness MFs', fontsize=13, fontweight='bold')
ax.set_xlabel('Value')
ax.set_ylabel('Membership')
ax.legend(fontsize=10)
ax.grid(alpha=0.3)

plt.tight_layout()
plt.savefig('A5_membership_functions.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A5_membership_functions.png")

# --- A6: Rules Heatmap (3 side-by-side) ---
fig, axes = plt.subplots(1, 3, figsize=(16, 5))
fig.suptitle('FIS Rule Base — 27 Rules (3×S.T × 3×S.G × 3×O.H)',
             fontsize=14, fontweight='bold', y=1.02)

oh_levels = ['L', 'M', 'H']
st_levels = ['L', 'M', 'H']
sg_levels = ['L', 'M', 'H']

level_to_num = {'VL': 0, 'L': 1, 'M': 2, 'H': 3, 'VH': 4}

# Build lookup
rule_lookup = {}
for r in rules_list:
    rule_lookup[(r['ST'], r['SG'], r['OH'])] = r

for oh_idx, oh_lev in enumerate(oh_levels):
    ax = axes[oh_idx]
    grid_vals = np.zeros((3, 3))
    cell_texts = [['' for _ in range(3)] for _ in range(3)]

    for i, st_lev in enumerate(st_levels):
        for j, sg_lev in enumerate(sg_levels):
            r = rule_lookup[(st_lev, sg_lev, oh_lev)]
            grid_vals[i, j] = level_to_num[r['output_set']]
            cell_texts[i][j] = f"{r['output_set']}\nw={r['weight']:.2f}"

    im = ax.imshow(grid_vals, cmap=plt.cm.RdYlGn, vmin=0, vmax=4, aspect='auto')

    for i in range(3):
        for j in range(3):
            color = 'white' if grid_vals[i, j] in [0, 4] else 'black'
            ax.text(j, i, cell_texts[i][j], ha='center', va='center',
                    fontsize=9, fontweight='bold', color=color)

    ax.set_xticks([0, 1, 2])
    ax.set_xticklabels(sg_levels)
    ax.set_yticks([0, 1, 2])
    ax.set_yticklabels(st_levels)
    ax.set_xlabel('S.G', fontsize=11)
    if oh_idx == 0:
        ax.set_ylabel('S.T', fontsize=11)
    ax.set_title(f'O.H = {"Low" if oh_lev == "L" else "Medium" if oh_lev == "M" else "High"}',
                 fontsize=12, fontweight='bold')

# Color legend on the right
from matplotlib.colors import ListedColormap, BoundaryNorm
cmap_discrete = ListedColormap([output_colors[k] for k in ['VL', 'L', 'M', 'H', 'VH']])
bounds = [-0.5, 0.5, 1.5, 2.5, 3.5, 4.5]
norm = BoundaryNorm(bounds, cmap_discrete.N)
sm = plt.cm.ScalarMappable(cmap=cmap_discrete, norm=norm)
sm.set_array([])
cbar = fig.colorbar(sm, ax=axes.tolist(), ticks=[0, 1, 2, 3, 4],
                    shrink=0.8, pad=0.02)
cbar.ax.set_yticklabels(['VL', 'L', 'M', 'H', 'VH'])

plt.tight_layout(rect=[0, 0, 0.92, 0.95])
plt.savefig('A6_rules_heatmap.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A6_rules_heatmap.png")

# --- A7: Rule Viewer (MATLAB-style) for input (5.0, 5.0, 5.0) ---
n_active = len(active_sample)
n_rows = n_active + 2  # header row + active rules + aggregation row
fig_height = 2.5 * (n_active + 2)
fig, axes = plt.subplots(n_rows, 4, figsize=(18, fig_height))

input_vals = [5.0, 5.0, 5.0]
input_labels = ['S.T', 'S.G', 'O.H']

# Row 0: Column headers
for col in range(3):
    ax = axes[0, col]
    ax.axis('off')
    ax.text(0.5, 0.5, f'{input_labels[col]} (input={input_vals[col]:.1f})',
            ha='center', va='center', fontsize=13, fontweight='bold',
            transform=ax.transAxes)
axes[0, 3].axis('off')
axes[0, 3].text(0.5, 0.5, 'Output', ha='center', va='center',
                fontsize=13, fontweight='bold', transform=axes[0, 3].transAxes)

# Per active rule rows
for row_idx, ar in enumerate(active_sample):
    rule = ar['rule']
    row = row_idx + 1

    # Input columns (0-2)
    input_sets = [rule['ST'], rule['SG'], rule['OH']]
    input_mus = [ar['mu_st'], ar['mu_sg'], ar['mu_oh']]

    for col in range(3):
        ax = axes[row, col]
        # Draw all input MFs in gray
        for lvl, params in INPUT_MF.items():
            mf = trimf_array(X_UNIVERSE, *params)
            ax.fill_between(X_UNIVERSE, mf, alpha=0.2, color='gray')
        # Fill active set in color
        active_set = input_sets[col]
        params = INPUT_MF[active_set]
        mf = trimf_array(X_UNIVERSE, *params)
        ax.fill_between(X_UNIVERSE, mf, alpha=0.45, color=input_colors[active_set])
        # Red dashed vertical at input value
        ax.axvline(input_vals[col], color='red', linestyle='--', linewidth=1.5)
        # Annotate mu
        ax.text(0.95, 0.85, f'\u03bc={input_mus[col]:.2f}',
                ha='right', va='top', fontsize=9, fontweight='bold',
                transform=ax.transAxes,
                bbox=dict(boxstyle='round,pad=0.2', facecolor='white', alpha=0.8))
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 1.15)
        ax.set_xticks([])
        ax.set_yticks([])
        for spine in ax.spines.values():
            spine.set_visible(False)

    # Output column (3)
    ax = axes[row, 3]
    out_set = rule['output_set']
    out_params = OUTPUT_MF[out_set]
    # Gray full output MF
    out_mf_full = trimf_array(X_UNIVERSE, *out_params)
    ax.fill_between(X_UNIVERSE, out_mf_full, alpha=0.2, color='gray')
    # Gold clipped area
    clipped = np.minimum(out_mf_full, ar['wfiring'])
    ax.fill_between(X_UNIVERSE, clipped, alpha=0.6, color='gold')
    # Blue dashed horizontal at wfiring
    ax.axhline(ar['wfiring'], color='blue', linestyle='--', linewidth=1.2, alpha=0.7)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 1.15)
    ax.set_xticks([])
    ax.set_yticks([])
    for spine in ax.spines.values():
        spine.set_visible(False)

    # Left y-label
    axes[row, 0].set_ylabel(
        f"{rule['id']}\n{rule['ST']}&{rule['SG']}&{rule['OH']}\u2192{out_set}\nw={rule['weight']:.2f}",
        fontsize=8, rotation=0, labelpad=55, va='center', ha='center')

# Final aggregation row
agg_row = n_active + 1
for col in range(3):
    axes[agg_row, col].axis('off')

ax = axes[agg_row, 3]
ax.fill_between(X_UNIVERSE, agg_sample, alpha=0.6, color='orange')
ax.axvline(cog_sample, color='red', linewidth=2.5)
ax.text(cog_sample, max(agg_sample) * 0.5 + 0.1,
        f'COG={cog_sample:.3f}\n{level_sample}',
        ha='left' if cog_sample < 5 else 'right',
        va='center', fontsize=11, fontweight='bold',
        bbox=dict(boxstyle='round,pad=0.3', facecolor='white', alpha=0.9))
ax.set_xlim(0, 10)
ax.set_ylim(0, max(max(agg_sample) * 1.15, 0.1))
ax.set_xticks([])
ax.set_yticks([])
for spine in ax.spines.values():
    spine.set_visible(False)
axes[agg_row, 0].set_ylabel('AGG', fontsize=10, fontweight='bold',
                             rotation=0, labelpad=40, va='center')

plt.tight_layout()
plt.savefig('A7_rule_viewer.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A7_rule_viewer.png")

# ═══════════════════════════════════════════════════════════════
# EXPORT
# ═══════════════════════════════════════════════════════════════
with open('fis_engine.pkl', 'wb') as f:
    pickle.dump({
        'rules_list': rules_list,
        'INPUT_MF':   INPUT_MF,
        'OUTPUT_MF':  OUTPUT_MF,
        'X_UNIVERSE': X_UNIVERSE,
        'W_ST': W_ST, 'W_SG': W_SG, 'W_OH': W_OH,
    }, f)
print("\nSaved: fis_engine.pkl")

# ═══════════════════════════════════════════════════════════════
# FINAL PRINT
# ═══════════════════════════════════════════════════════════════
dist_str = ' '.join(f"{k}={v}" for k, v in sorted(set_counts.items(),
                    key=lambda x: ['VL','L','M','H','VH'].index(x[0])))

print(f"""
========================================
 SCRIPT 2 COMPLETE — FIS Engine
   Rules: 27 total | {dist_str}
   Sample input (5.0, 5.0, 5.0):
     Active rules: {len(active_sample)}/27
     COG = {cog_sample:.3f}  ->  Level: {level_sample}
   Figures saved: A5, A6, A7 (dpi=300)
   Export saved: fis_engine.pkl
========================================""")
