#!/usr/bin/env python3
"""
Script 1 of 4 — Fuzzy AHP: Chang's Extent Analysis
Dimensions: S.T, S.G, O.H  |  17 experts  |  TFN arithmetic throughout
OUTPUT: ahp_weights.pkl + A1–A4 figures (dpi=300)
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch
import pickle

# ═══════════════════════════════════════════════════════════════
# CORE TFN FUNCTIONS
# ═══════════════════════════════════════════════════════════════

def tfn_add(tfns):
    """Fuzzy addition of a list of TFNs: sum each component."""
    l = sum(t[0] for t in tfns)
    m = sum(t[1] for t in tfns)
    u = sum(t[2] for t in tfns)
    return (l, m, u)


def tfn_multiply(t1, t2):
    """Fuzzy multiplication of two TFNs."""
    return (t1[0] * t2[0], t1[1] * t2[1], t1[2] * t2[2])


def tfn_reciprocal(tfn):
    """(l, m, u) → (1/u, 1/m, 1/l) — order reverses."""
    l, m, u = tfn
    return (1.0 / u, 1.0 / m, 1.0 / l)


def tfn_geomean(tfns):
    """Geometric mean of a list of TFNs (component-wise)."""
    n = len(tfns)
    l = np.prod([t[0] for t in tfns]) ** (1.0 / n)
    m = np.prod([t[1] for t in tfns]) ** (1.0 / n)
    u = np.prod([t[2] for t in tfns]) ** (1.0 / n)
    return (l, m, u)


# ═══════════════════════════════════════════════════════════════
# INPUT DATA
# ═══════════════════════════════════════════════════════════════

# (value, winner) for pairs: ST_vs_SG, ST_vs_OH, SG_vs_OH
ahp_data = [
    (4, 'SG', 6, 'OH', 3, 'OH'),   # Expert 1
    (3, 'SG', 2, 'ST', 4, 'SG'),   # Expert 2
    (9, 'ST', 7, 'ST', 3, 'SG'),   # Expert 3
    (2, 'SG', 7, 'OH', 5, 'OH'),   # Expert 4
    (6, 'SG', 3, 'OH', 4, 'SG'),   # Expert 5
    (4, 'ST', 5, 'ST', 2, 'SG'),   # Expert 6
    (3, 'SG', 6, 'OH', 4, 'OH'),   # Expert 7
    (2, 'SG', 8, 'OH', 5, 'OH'),   # Expert 8
    (8, 'ST', 6, 'ST', 3, 'SG'),   # Expert 9
    (5, 'SG', 3, 'OH', 4, 'SG'),   # Expert 10
    (3, 'SG', 7, 'OH', 4, 'OH'),   # Expert 11
    (6, 'SG', 4, 'OH', 3, 'SG'),   # Expert 12
    (5, 'ST', 4, 'OH', 6, 'OH'),   # Expert 13
    (9, 'ST', 6, 'ST', 3, 'SG'),   # Expert 14
    (2, 'SG', 8, 'OH', 5, 'OH'),   # Expert 15
    (4, 'ST', 5, 'ST', 3, 'SG'),   # Expert 16
    (3, 'SG', 7, 'OH', 4, 'OH'),   # Expert 17
]

saaty_tfn = {
    1: (1., 1., 1.),  2: (1., 2., 3.),  3: (2., 3., 4.),  4: (3., 4., 5.),
    5: (4., 5., 6.),  6: (5., 6., 7.),  7: (6., 7., 8.),  8: (7., 8., 9.),
    9: (8., 9., 10.)
}

dim_names = ['S.T', 'S.G', 'O.H']
dim_idx = {'ST': 0, 'SG': 1, 'OH': 2}
pairs = [('ST', 'SG'), ('ST', 'OH'), ('SG', 'OH')]

# ═══════════════════════════════════════════════════════════════
# STEP 1 — Build per-expert 3×3 fuzzy matrices
# ═══════════════════════════════════════════════════════════════
print("=" * 60)
print("STEP 1 — Per-expert 3×3 Fuzzy Comparison Matrices")
print("=" * 60)

expert_matrices = []

for k, row in enumerate(ahp_data):
    mat = [[(1., 1., 1.) for _ in range(3)] for _ in range(3)]
    # Unpack the 3 pairs
    pair_vals = [
        (row[0], row[1], 'ST', 'SG'),
        (row[2], row[3], 'ST', 'OH'),
        (row[4], row[5], 'SG', 'OH'),
    ]
    for val, winner, first, second in pair_vals:
        i = dim_idx[first]
        j = dim_idx[second]
        tfn_val = saaty_tfn[val]
        if winner == first:
            mat[i][j] = tfn_val
            mat[j][i] = tfn_reciprocal(tfn_val)
        else:
            mat[i][j] = tfn_reciprocal(tfn_val)
            mat[j][i] = tfn_val

    expert_matrices.append(mat)
    print(f"\nExpert {k+1}:")
    for r in range(3):
        row_str = "  ".join(f"({mat[r][c][0]:.3f}, {mat[r][c][1]:.3f}, {mat[r][c][2]:.3f})"
                            for c in range(3))
        print(f"  {dim_names[r]:4s} | {row_str}")

# ═══════════════════════════════════════════════════════════════
# STEP 2 — Aggregate via geometric mean across 17 experts
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("STEP 2 — Aggregated Fuzzy Comparison Matrix (Geometric Mean)")
print("=" * 60)

agg = [[(0., 0., 0.) for _ in range(3)] for _ in range(3)]

# Compute upper triangle + diagonal via geomean
for i in range(3):
    for j in range(3):
        if i == j:
            agg[i][j] = (1., 1., 1.)
        elif i < j:
            tfns = [expert_matrices[k][i][j] for k in range(17)]
            agg[i][j] = tfn_geomean(tfns)
            agg[j][i] = tfn_reciprocal(agg[i][j])

print(f"\n{'':6s}{'S.T':>28s}{'S.G':>28s}{'O.H':>28s}")
print("-" * 90)
for r in range(3):
    row_str = "  ".join(f"({agg[r][c][0]:7.4f}, {agg[r][c][1]:7.4f}, {agg[r][c][2]:7.4f})"
                        for c in range(3))
    print(f"{dim_names[r]:4s} | {row_str}")

# ═══════════════════════════════════════════════════════════════
# STEP 3 — Chang's Extent Analysis
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("STEP 3 — Chang's Extent Analysis")
print("=" * 60)

# 3.1  Row sums
row_sums = []
for i in range(3):
    rs = tfn_add([agg[i][j] for j in range(3)])
    row_sums.append(rs)
    print(f"  Row sum {dim_names[i]:s} = ({rs[0]:.4f}, {rs[1]:.4f}, {rs[2]:.4f})")

# 3.2  Total sum
total = tfn_add(row_sums)
print(f"\n  Total sum = ({total[0]:.4f}, {total[1]:.4f}, {total[2]:.4f})")

# 3.3  Synthetic extents  S_i = row_sum_i × reciprocal(total)
total_recip = tfn_reciprocal(total)
print(f"  1/Total   = ({total_recip[0]:.6f}, {total_recip[1]:.6f}, {total_recip[2]:.6f})")

S = []
for i in range(3):
    si = tfn_multiply(row_sums[i], total_recip)
    S.append(si)
    print(f"  S({dim_names[i]:s}) = ({si[0]:.6f}, {si[1]:.6f}, {si[2]:.6f})")

# 3.4  Degree of possibility V(Si >= Sj)
def degree_of_possibility(si, sj):
    """V(Si >= Sj)"""
    if si[1] >= sj[1]:
        return 1.0
    if si[2] <= sj[0]:
        return 0.0
    return (sj[0] - si[2]) / ((si[1] - si[2]) - (sj[1] - sj[0]))

print("\n  Degree of Possibility Matrix V(Si >= Sj):")
print(f"  {'':8s}", end="")
for j in range(3):
    print(f"  {dim_names[j]:>8s}", end="")
print()

V = np.zeros((3, 3))
for i in range(3):
    print(f"  {dim_names[i]:8s}", end="")
    for j in range(3):
        if i == j:
            V[i][j] = 1.0
        else:
            V[i][j] = degree_of_possibility(S[i], S[j])
        print(f"  {V[i][j]:8.4f}", end="")
    print()

# 3.5  d'(Ai) = min over j≠i
d_prime = []
for i in range(3):
    vals = [V[i][j] for j in range(3) if j != i]
    d_prime.append(min(vals))
print(f"\n  d' values: {[f'{d:.4f}' for d in d_prime]}")

# 3.6  Normalize
d_sum = sum(d_prime)
W = [d / d_sum for d in d_prime]

W_ST, W_SG, W_OH = W[0], W[1], W[2]

print(f"\n  Final Weights (normalized):")
print(f"    W_ST = {W_ST:.4f}  ({W_ST*100:.2f}%)")
print(f"    W_SG = {W_SG:.4f}  ({W_SG*100:.2f}%)")
print(f"    W_OH = {W_OH:.4f}  ({W_OH*100:.2f}%)")

# ═══════════════════════════════════════════════════════════════
# STEP 4 — Consistency Ratio (per expert, crisp approximation)
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("STEP 4 — Consistency Ratios (Crisp Approximation, m-values)")
print("=" * 60)

RI_3 = 0.58
CRs = np.zeros(17)

for k in range(17):
    # Build crisp matrix from m-values
    A = np.zeros((3, 3))
    for i in range(3):
        for j in range(3):
            A[i][j] = expert_matrices[k][i][j][1]  # m-value

    # Geometric mean of rows, normalized
    gm = np.prod(A, axis=1) ** (1.0 / 3.0)
    w = gm / gm.sum()

    # lambda_max
    Aw = A @ w
    ratios = Aw / w
    lambda_max = ratios.mean()

    CI = (lambda_max - 3.0) / 2.0
    CR = CI / RI_3
    CRs[k] = CR

    status = "OK" if CR < 0.10 else "WARN" if CR < 0.15 else "FAIL"
    print(f"  Expert {k+1:2d}: lambda_max={lambda_max:.4f}  CI={CI:.4f}  CR={CR:.4f}  [{status}]")

consistent_count = int(np.sum(CRs < 0.10))
print(f"\n  Consistent experts (CR < 0.10): {consistent_count}/17")

# ═══════════════════════════════════════════════════════════════
# FIGURES
# ═══════════════════════════════════════════════════════════════
print("\n" + "=" * 60)
print("Generating Figures ...")
print("=" * 60)

colors = ['#2196F3', '#FF9800', '#4CAF50']  # blue, orange, green

# --- A1: Horizontal bar chart + pie inset ---
fig, ax = plt.subplots(figsize=(10, 5))

weights = [W_ST, W_SG, W_OH]
labels = ['S.T', 'S.G', 'O.H']

# Compute TFN uncertainty ranges via normalized bounds
# W_low[i] = S[i].l / sum(S[j].u)  ;  W_high[i] = S[i].u / sum(S[j].l)
sum_u = sum(S[j][2] for j in range(3))
sum_l = sum(S[j][0] for j in range(3))
W_low  = [S[i][0] / sum_u for i in range(3)]
W_high = [S[i][2] / sum_l for i in range(3)]
err_low  = [max(0, weights[i] - W_low[i]) for i in range(3)]
err_high = [max(0, W_high[i] - weights[i]) for i in range(3)]

bars = ax.barh(labels, [w * 100 for w in weights], color=colors, edgecolor='white',
               height=0.5, zorder=3)
ax.errorbar([w * 100 for w in weights], labels,
            xerr=[[e * 100 for e in err_low], [e * 100 for e in err_high]],
            fmt='none', ecolor='black', capsize=5, capthick=1.5, zorder=4)

for bar, w in zip(bars, weights):
    ax.text(bar.get_width() / 2, bar.get_y() + bar.get_height() / 2,
            f'{w*100:.2f}%', ha='center', va='center',
            fontweight='bold', color='white', fontsize=12)

ax.set_xlabel('Weight (%)', fontsize=12)
ax.set_title('Fuzzy AHP Dimension Weights', fontsize=14, fontweight='bold')
ax.set_xlim(0, max(w * 100 for w in weights) + 25)
fig.text(0.5, 0.92, "Chang's Extent Analysis | N=17 Experts",
         ha='center', fontsize=10, style='italic', color='gray')
ax.grid(axis='x', alpha=0.3, zorder=0)

# Pie inset
ax_inset = fig.add_axes([0.68, 0.45, 0.28, 0.45])
ax_inset.pie(weights, labels=labels, colors=colors, autopct='%1.1f%%',
             startangle=90, textprops={'fontsize': 9})

plt.savefig('A1_ahp_weights.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A1_ahp_weights.png")

# --- A2: 3×3 TFN triangle grid ---
fig, axes = plt.subplots(3, 3, figsize=(11, 9))
fig.suptitle('Aggregated Fuzzy Comparison Matrix (TFN Triangles)',
             fontsize=14, fontweight='bold', y=0.98)

for i in range(3):
    for j in range(3):
        ax = axes[i][j]
        ax.set_xlim(-0.5, 12.5)
        ax.set_ylim(-0.1, 1.3)
        ax.set_xticks([])
        ax.set_yticks([])

        if i == 0:
            ax.set_title(dim_names[j], fontsize=12, fontweight='bold')
        if j == 0:
            ax.set_ylabel(dim_names[i], fontsize=12, fontweight='bold', rotation=0,
                          labelpad=30, va='center')

        if i == j:
            # Diagonal
            ax.set_facecolor('#f0f0f0')
            ax.text(6, 0.6, '(1, 1, 1)', ha='center', va='center',
                    fontsize=13, fontweight='bold', color='#555')
        else:
            l, m, u = agg[i][j]
            # Triangle
            triangle = plt.Polygon([(l, 0), (m, 1), (u, 0)],
                                   closed=True, alpha=0.3,
                                   facecolor=colors[j], edgecolor=colors[j],
                                   linewidth=2)
            ax.add_patch(triangle)
            # Annotate
            ax.text(l, -0.08, f'l={l:.2f}', ha='center', fontsize=8, color='red')
            ax.text(m, 1.1, f'm={m:.2f}', ha='center', fontsize=8, color='blue')
            ax.text(u, -0.08, f'u={u:.2f}', ha='center', fontsize=8, color='green')
            ax.axhline(0, color='gray', linewidth=0.5)

plt.tight_layout(rect=[0.05, 0, 1, 0.95])
plt.savefig('A2_ahp_tfn_matrix.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A2_ahp_tfn_matrix.png")

# --- A3: Radar / spider chart ---
fig, ax = plt.subplots(figsize=(7, 7), subplot_kw=dict(polar=True))

angles = np.linspace(0, 2 * np.pi, 3, endpoint=False).tolist()
angles += angles[:1]  # close polygon

vals = [w * 100 for w in weights]
vals_close = vals + vals[:1]

# TFN bounds for uncertainty band (normalized)
vals_low = [W_low[i] * 100 for i in range(3)]
vals_high = [W_high[i] * 100 for i in range(3)]
vals_low_close = vals_low + vals_low[:1]
vals_high_close = vals_high + vals_high[:1]

ax.plot(angles, vals_close, 'o-', linewidth=2, color='#2196F3', markersize=8)
ax.fill(angles, vals_close, alpha=0.25, color='#2196F3')

# Uncertainty band
ax.fill_between(angles, vals_low_close, vals_high_close, alpha=0.10, color='orange',
                label='TFN uncertainty (l to u)')

# Equal weight reference
eq = [33.33] * 4
ax.plot(angles, eq, '--', color='gray', linewidth=1.5, alpha=0.7, label='Equal weight (33.3%)')

ax.set_xticks(angles[:-1])
ax.set_xticklabels([f'{dim_names[i]}\n{weights[i]*100:.2f}%' for i in range(3)],
                   fontsize=11, fontweight='bold')
ax.set_title('Fuzzy AHP Dimension Weights — Radar', fontsize=13,
             fontweight='bold', pad=20)
ax.legend(loc='lower right', bbox_to_anchor=(1.25, -0.05), fontsize=9)

plt.savefig('A3_ahp_radar.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A3_ahp_radar.png")

# --- A4: Expert consistency bar chart ---
fig, ax = plt.subplots(figsize=(12, 5))

bar_colors = []
for cr in CRs:
    if cr < 0.10:
        bar_colors.append('#4CAF50')
    elif cr < 0.15:
        bar_colors.append('#FF9800')
    else:
        bar_colors.append('#F44336')

x = np.arange(1, 18)
bars = ax.bar(x, CRs, color=bar_colors, edgecolor='white', zorder=3)

for xi, cr in zip(x, CRs):
    ax.text(xi, cr + 0.005, f'{cr:.3f}', ha='center', va='bottom', fontsize=8, rotation=45)

ax.axhline(0.10, color='red', linestyle='--', linewidth=1.5, label='CR = 0.10 threshold', zorder=4)
ax.set_xlabel('Expert', fontsize=12)
ax.set_ylabel('Consistency Ratio (CR)', fontsize=12)
ax.set_title(f'{consistent_count}/17 experts meet CR < 0.10', fontsize=14, fontweight='bold')
ax.set_xticks(x)
ax.set_xticklabels([f'E{i}' for i in x])
ax.legend(fontsize=10)
ax.grid(axis='y', alpha=0.3, zorder=0)

# Legend patches
p_green = mpatches.Patch(color='#4CAF50', label='CR < 0.10')
p_orange = mpatches.Patch(color='#FF9800', label='0.10 ≤ CR < 0.15')
p_red = mpatches.Patch(color='#F44336', label='CR ≥ 0.15')
ax.legend(handles=[p_green, p_orange, p_red,
                   plt.Line2D([0], [0], color='red', linestyle='--', label='Threshold')],
          fontsize=9, loc='upper right')

plt.savefig('A4_ahp_cr.png', dpi=300, bbox_inches='tight')
plt.close()
print("  Saved: A4_ahp_cr.png")

# ═══════════════════════════════════════════════════════════════
# EXPORT
# ═══════════════════════════════════════════════════════════════
with open('ahp_weights.pkl', 'wb') as f:
    pickle.dump({
        'W_ST': W_ST, 'W_SG': W_SG, 'W_OH': W_OH,
        'S_extents': S,        # list of 3 TFNs
        'CRs': CRs,            # numpy array shape (17,)
    }, f)
print("\nSaved: ahp_weights.pkl")

# ═══════════════════════════════════════════════════════════════
# FINAL PRINT
# ═══════════════════════════════════════════════════════════════
print(f"""
========================================
 SCRIPT 1 COMPLETE — Fuzzy AHP
   W_ST = {W_ST*100:.2f}%
   W_SG = {W_SG*100:.2f}%
   W_OH = {W_OH*100:.2f}%
   Consistent experts (CR<0.10): {consistent_count}/17
   Figures saved: A1–A4 (dpi=300)
   Export saved: ahp_weights.pkl
========================================""")
