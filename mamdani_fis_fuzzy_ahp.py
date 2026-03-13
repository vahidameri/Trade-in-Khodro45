#!/usr/bin/env python3
"""
Mamdani Fuzzy Inference System + Fuzzy AHP (Chang's Extent Analysis)
====================================================================
Evaluates organizational readiness for Generative AI adoption
in digital marketing content production.

Dimensions:
  S.T = Structural-Technological readiness
  S.G = Strategic-Governance readiness
  O.H = Operational-Human readiness

Output: Overall GenAI Readiness Level (0-10 scale)
"""

# ============================================================
# SECTION 0: Imports and Configuration
# ============================================================
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.colors import ListedColormap
from mpl_toolkits.mplot3d import Axes3D
import skfuzzy as fuzz
from itertools import product
import warnings
warnings.filterwarnings('ignore')

plt.rcParams['figure.dpi'] = 150
plt.rcParams['font.size'] = 10

OUTPUT_DIR = ''  # Save in current directory

# ============================================================
# SECTION 1: Input Data
# ============================================================

# --- PART A: Fuzzy AHP Pairwise Comparison Data (17 experts) ---
# Format: (value, 'who_is_better')
# ST_vs_SG, ST_vs_OH, SG_vs_OH
expert_comparisons = [
    # Expert 1
    {'ST_SG': (4, 'SG'), 'ST_OH': (6, 'OH'), 'SG_OH': (3, 'OH')},
    # Expert 2
    {'ST_SG': (3, 'SG'), 'ST_OH': (2, 'ST'), 'SG_OH': (4, 'SG')},
    # Expert 3
    {'ST_SG': (9, 'ST'), 'ST_OH': (7, 'ST'), 'SG_OH': (3, 'SG')},
    # Expert 4
    {'ST_SG': (2, 'SG'), 'ST_OH': (7, 'OH'), 'SG_OH': (5, 'OH')},
    # Expert 5
    {'ST_SG': (6, 'SG'), 'ST_OH': (3, 'OH'), 'SG_OH': (4, 'SG')},
    # Expert 6
    {'ST_SG': (4, 'ST'), 'ST_OH': (5, 'ST'), 'SG_OH': (2, 'SG')},
    # Expert 7
    {'ST_SG': (3, 'SG'), 'ST_OH': (6, 'OH'), 'SG_OH': (4, 'OH')},
    # Expert 8
    {'ST_SG': (2, 'SG'), 'ST_OH': (8, 'OH'), 'SG_OH': (5, 'OH')},
    # Expert 9
    {'ST_SG': (8, 'ST'), 'ST_OH': (6, 'ST'), 'SG_OH': (3, 'SG')},
    # Expert 10
    {'ST_SG': (5, 'SG'), 'ST_OH': (3, 'OH'), 'SG_OH': (4, 'SG')},
    # Expert 11
    {'ST_SG': (3, 'SG'), 'ST_OH': (7, 'OH'), 'SG_OH': (4, 'OH')},
    # Expert 12
    {'ST_SG': (6, 'SG'), 'ST_OH': (4, 'OH'), 'SG_OH': (3, 'SG')},
    # Expert 13
    {'ST_SG': (5, 'ST'), 'ST_OH': (4, 'OH'), 'SG_OH': (6, 'OH')},
    # Expert 14
    {'ST_SG': (9, 'ST'), 'ST_OH': (6, 'ST'), 'SG_OH': (3, 'SG')},
    # Expert 15
    {'ST_SG': (2, 'SG'), 'ST_OH': (8, 'OH'), 'SG_OH': (5, 'OH')},
    # Expert 16
    {'ST_SG': (4, 'ST'), 'ST_OH': (5, 'ST'), 'SG_OH': (3, 'SG')},
    # Expert 17
    {'ST_SG': (3, 'SG'), 'ST_OH': (7, 'OH'), 'SG_OH': (4, 'OH')},
]

# --- PART B: FIS Rules Data ---
rules_data = {
    'R1':  {'cond': ('L','L','L'), 'scores': [2,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1]},
    'R2':  {'cond': ('L','L','M'), 'scores': [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]},
    'R3':  {'cond': ('L','L','H'), 'scores': [2,1,3,2,2,1,4,1,3,3,2,2,1,3,2,1,3]},
    'R4':  {'cond': ('L','M','L'), 'scores': [1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1]},
    'R5':  {'cond': ('L','M','M'), 'scores': [2,2,1,1,3,1,2,1,1,3,2,2,2,1,2,1,2]},
    'R6':  {'cond': ('L','M','H'), 'scores': [2,2,2,2,2,2,3,1,2,2,3,2,3,2,2,2,3]},
    'R7':  {'cond': ('L','H','L'), 'scores': [1,1,1,1,1,2,1,1,1,1,1,1,1,2,1,1,1]},
    'R8':  {'cond': ('L','H','M'), 'scores': [1,3,2,1,2,3,2,1,1,2,3,1,3,3,1,3,2]},
    'R9':  {'cond': ('L','H','H'), 'scores': [2,2,3,2,1,3,2,1,1,2,4,3,3,2,2,3,2]},
    'R10': {'cond': ('M','L','L'), 'scores': [1,1,1,2,3,2,1,3,2,1,1,2,2,2,2,2,1]},
    'R11': {'cond': ('M','L','M'), 'scores': [1,3,3,2,2,1,2,1,2,3,2,2,1,2,1,2,3]},
    'R12': {'cond': ('M','L','H'), 'scores': [4,3,4,4,4,1,4,4,4,4,5,4,3,2,5,2,4]},
    'R13': {'cond': ('M','M','L'), 'scores': [1,2,1,2,3,1,1,2,2,1,1,1,2,1,3,1,1]},
    'R14': {'cond': ('M','M','M'), 'scores': [4,3,2,3,2,4,2,3,3,4,4,3,2,3,2,3,4]},
    'R15': {'cond': ('M','M','H'), 'scores': [3,4,3,4,2,3,4,5,5,4,4,4,4,3,4,3,4]},
    'R16': {'cond': ('M','H','L'), 'scores': [3,3,1,2,2,3,1,3,1,1,1,3,3,1,1,3,1]},
    'R17': {'cond': ('M','H','M'), 'scores': [4,2,4,3,3,5,4,3,3,2,3,3,3,4,3,3,3]},
    'R18': {'cond': ('M','H','H'), 'scores': [4,5,4,5,3,4,5,5,5,5,5,5,5,4,5,4,5]},
    'R19': {'cond': ('H','L','L'), 'scores': [2,2,1,2,1,1,1,3,2,1,1,2,2,1,3,1,2]},
    'R20': {'cond': ('H','L','M'), 'scores': [2,3,4,3,3,1,4,2,3,3,3,3,2,4,3,2,3]},
    'R21': {'cond': ('H','L','H'), 'scores': [4,3,4,4,3,2,4,5,4,5,5,4,3,3,4,5,4]},
    'R22': {'cond': ('H','M','L'), 'scores': [2,3,3,3,4,4,2,2,3,1,2,4,2,4,4,4,3]},
    'R23': {'cond': ('H','M','M'), 'scores': [3,3,3,4,3,3,4,2,3,3,3,4,3,4,2,4,2]},
    'R24': {'cond': ('H','M','H'), 'scores': [3,4,5,5,3,3,4,5,5,4,5,4,3,4,4,5,5]},
    'R25': {'cond': ('H','H','L'), 'scores': [2,3,2,2,3,5,2,3,3,3,2,3,4,3,3,4,2]},
    'R26': {'cond': ('H','H','M'), 'scores': [4,4,5,5,5,4,4,5,4,5,4,4,5,5,5,5,4]},
    'R27': {'cond': ('H','H','H'), 'scores': [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5]},
}

rule_weights = {
    'R1':0.94,'R2':1.00,'R3':0.35,'R4':1.00,'R5':0.47,'R6':0.71,
    'R7':0.88,'R8':0.35,'R9':0.47,'R10':0.47,'R11':0.47,'R12':0.59,
    'R13':0.59,'R14':0.41,'R15':0.53,'R16':0.47,'R17':0.53,'R18':0.65,
    'R19':0.47,'R20':0.53,'R21':0.35,'R22':0.35,'R23':0.59,'R24':0.41,
    'R25':0.47,'R26':0.47,'R27':1.00
}

# Saaty TFN conversion table
saaty_tfn = {
    1: (1, 1, 1),
    2: (1, 2, 3),
    3: (2, 3, 4),
    4: (3, 4, 5),
    5: (4, 5, 6),
    6: (5, 6, 7),
    7: (6, 7, 8),
    8: (7, 8, 9),
    9: (8, 9, 10),
}

# ============================================================
# SECTION 2: Fuzzy AHP — Chang's Method
# ============================================================
print("=" * 60)
print("       FUZZY AHP — Chang's Extent Analysis")
print("=" * 60)

# 2.1 Build crisp pairwise matrix per expert
def build_crisp_matrix(comp):
    """Build 3x3 crisp pairwise comparison matrix.
    Rows/cols = [S.T(0), S.G(1), O.H(2)]
    """
    m = np.ones((3, 3))

    # S.T vs S.G
    val, who = comp['ST_SG']
    if who == 'ST':
        m[0, 1] = val
        m[1, 0] = 1.0 / val
    else:  # SG better
        m[0, 1] = 1.0 / val
        m[1, 0] = val

    # S.T vs O.H
    val, who = comp['ST_OH']
    if who == 'ST':
        m[0, 2] = val
        m[2, 0] = 1.0 / val
    else:  # OH better
        m[0, 2] = 1.0 / val
        m[2, 0] = val

    # S.G vs O.H
    val, who = comp['SG_OH']
    if who == 'SG':
        m[1, 2] = val
        m[2, 1] = 1.0 / val
    else:  # OH better
        m[1, 2] = 1.0 / val
        m[2, 1] = val

    return m


# 2.2 Convert crisp to TFN
def crisp_to_tfn(crisp_val):
    """Convert crisp Saaty value to TFN. Handles reciprocals."""
    if crisp_val >= 1:
        int_val = int(round(crisp_val))
        int_val = min(max(int_val, 1), 9)
        return saaty_tfn[int_val]
    else:
        recip = 1.0 / crisp_val
        int_val = int(round(recip))
        int_val = min(max(int_val, 1), 9)
        l, m, u = saaty_tfn[int_val]
        return (1.0 / u, 1.0 / m, 1.0 / l)


def build_fuzzy_matrix(crisp_matrix):
    """Convert 3x3 crisp matrix to 3x3 fuzzy (TFN) matrix."""
    n = crisp_matrix.shape[0]
    l_mat = np.zeros((n, n))
    m_mat = np.zeros((n, n))
    u_mat = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            tfn = crisp_to_tfn(crisp_matrix[i, j])
            l_mat[i, j] = tfn[0]
            m_mat[i, j] = tfn[1]
            u_mat[i, j] = tfn[2]
    return l_mat, m_mat, u_mat


# Build all expert fuzzy matrices
all_l = []
all_m = []
all_u = []

for k, comp in enumerate(expert_comparisons):
    crisp = build_crisp_matrix(comp)
    l_k, m_k, u_k = build_fuzzy_matrix(crisp)
    all_l.append(l_k)
    all_m.append(m_k)
    all_u.append(u_k)

# 2.3 Aggregate using geometric mean
n_experts = len(expert_comparisons)
n_dim = 3

l_agg = np.ones((n_dim, n_dim))
m_agg = np.ones((n_dim, n_dim))
u_agg = np.ones((n_dim, n_dim))

for i in range(n_dim):
    for j in range(n_dim):
        l_prod = np.prod([all_l[k][i, j] for k in range(n_experts)])
        m_prod = np.prod([all_m[k][i, j] for k in range(n_experts)])
        u_prod = np.prod([all_u[k][i, j] for k in range(n_experts)])
        l_agg[i, j] = l_prod ** (1.0 / n_experts)
        m_agg[i, j] = m_prod ** (1.0 / n_experts)
        u_agg[i, j] = u_prod ** (1.0 / n_experts)

dim_names = ['S.T', 'S.G', 'O.H']

print("\nAggregated Fuzzy Pairwise Comparison Matrix (l, m, u):")
print("-" * 60)
for i in range(n_dim):
    for j in range(n_dim):
        print(f"  [{dim_names[i]} vs {dim_names[j]}]: "
              f"({l_agg[i,j]:.4f}, {m_agg[i,j]:.4f}, {u_agg[i,j]:.4f})")

# 2.4 Chang's Extent Analysis
# Step A: Fuzzy synthetic extents
row_sums_l = np.sum(l_agg, axis=1)
row_sums_m = np.sum(m_agg, axis=1)
row_sums_u = np.sum(u_agg, axis=1)

total_l = np.sum(l_agg)
total_m = np.sum(m_agg)
total_u = np.sum(u_agg)

# S_i = (row_l / total_u, row_m / total_m, row_u / total_l)
S = []
for i in range(n_dim):
    s_l = row_sums_l[i] / total_u
    s_m = row_sums_m[i] / total_m
    s_u = row_sums_u[i] / total_l
    S.append((s_l, s_m, s_u))

print("\nFuzzy Synthetic Extents S_i:")
print("-" * 40)
for i in range(n_dim):
    print(f"  S_{dim_names[i]} = ({S[i][0]:.4f}, {S[i][1]:.4f}, {S[i][2]:.4f})")


# Step B: Degree of possibility
def degree_of_possibility(S1, S2):
    """V(S1 >= S2) where S1=(l1,m1,u1), S2=(l2,m2,u2)"""
    l1, m1, u1 = S1
    l2, m2, u2 = S2
    if m1 >= m2:
        return 1.0
    elif u1 <= l2:
        return 0.0
    else:
        return (l2 - u1) / ((m1 - u1) - (m2 - l2))


print("\nDegree of Possibility V(S_i >= S_j):")
print("-" * 40)
V_matrix = np.zeros((n_dim, n_dim))
for i in range(n_dim):
    for j in range(n_dim):
        if i == j:
            V_matrix[i, j] = 1.0
        else:
            V_matrix[i, j] = degree_of_possibility(S[i], S[j])
        print(f"  V(S_{dim_names[i]} >= S_{dim_names[j]}) = {V_matrix[i,j]:.4f}")

# Step C: Minimum degree
d_prime = []
for i in range(n_dim):
    vals = [V_matrix[i, j] for j in range(n_dim) if j != i]
    d_prime.append(min(vals))

print("\nd'(A_i) values:")
print("-" * 40)
for i in range(n_dim):
    print(f"  d'({dim_names[i]}) = {d_prime[i]:.4f}")

# Step D: Normalize
W_sum = sum(d_prime)
W_normalized = [w / W_sum for w in d_prime]

print("\nFinal Normalized Weights:")
print("-" * 40)
for i in range(n_dim):
    print(f"  W_{dim_names[i]} = {W_normalized[i]:.4f} ({W_normalized[i]*100:.2f}%)")

W_ST, W_SG, W_OH = W_normalized

# ============================================================
# SECTION 2.5: AHP Visualizations
# ============================================================

# Figure 1 — AHP Weights Bar Chart
fig1, ax1 = plt.subplots(figsize=(8, 5))
colors_ahp = ['#2196F3', '#FF9800', '#4CAF50']
bars = ax1.bar(dim_names, W_normalized, color=colors_ahp, width=0.5, edgecolor='black')
for bar, w in zip(bars, W_normalized):
    ax1.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.01,
             f'{w*100:.2f}%', ha='center', va='bottom', fontweight='bold', fontsize=12)
ax1.set_ylabel('Weight')
ax1.set_title("Fuzzy AHP Weights \u2014 Chang's Extent Analysis", fontweight='bold')
ax1.set_ylim(0, max(W_normalized) * 1.2)
ax1.grid(axis='y', alpha=0.3)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}01_ahp_weights.png', dpi=150, bbox_inches='tight')
plt.close()
print("\nSaved: 01_ahp_weights.png")

# Figure 2 — TFN Matrix
fig2, axes2 = plt.subplots(3, 3, figsize=(12, 10))
x_tfn = np.linspace(0, 12, 500)

for i in range(3):
    for j in range(3):
        ax = axes2[i][j]
        l_v, m_v, u_v = l_agg[i, j], m_agg[i, j], u_agg[i, j]

        # Draw triangular shape
        tri_x = [l_v, m_v, u_v]
        tri_y = [0, 1, 0]
        ax.fill(tri_x, tri_y, alpha=0.3, color='steelblue')
        ax.plot(tri_x, tri_y, 'b-', linewidth=2)

        # Mark points
        ax.plot(l_v, 0, 'ro', markersize=5)
        ax.plot(m_v, 1, 'ro', markersize=5)
        ax.plot(u_v, 0, 'ro', markersize=5)

        ax.set_title(f'{dim_names[i]} vs {dim_names[j]}', fontsize=9)
        ax.set_xlabel(f'l={l_v:.2f}, m={m_v:.2f}, u={u_v:.2f}', fontsize=7)
        ax.set_ylim(-0.1, 1.2)
        ax.set_xlim(max(0, l_v - 1), u_v + 1)
        ax.grid(alpha=0.3)

fig2.suptitle('Aggregated Fuzzy Pairwise Comparison Matrix (TFN)', fontweight='bold', fontsize=13)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}02_ahp_tfn_matrix.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 02_ahp_tfn_matrix.png")

# Figure 3 — Radar Chart
fig3, ax3 = plt.subplots(figsize=(7, 7), subplot_kw=dict(polar=True))
angles = np.linspace(0, 2 * np.pi, n_dim, endpoint=False).tolist()
values = W_normalized + [W_normalized[0]]
angles += angles[:1]

ax3.fill(angles, values, alpha=0.25, color='steelblue')
ax3.plot(angles, values, 'o-', linewidth=2, color='steelblue')
ax3.set_xticks(angles[:-1])
ax3.set_xticklabels([f'{dim_names[i]}\n({W_normalized[i]*100:.1f}%)' for i in range(n_dim)],
                     fontsize=11, fontweight='bold')
ax3.set_title("Fuzzy AHP Weights \u2014 Radar Chart", fontweight='bold', pad=20)
ax3.set_ylim(0, max(W_normalized) * 1.3)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}03_ahp_radar.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 03_ahp_radar.png")

# ============================================================
# SECTION 3: Membership Functions
# ============================================================

x = np.linspace(0, 10, 1000)


def trimf(x_universe, params):
    """Triangular MF: params = (a, b, c)"""
    a, b, c = params
    y = np.zeros_like(x_universe, dtype=float)
    # rising slope
    mask1 = (x_universe > a) & (x_universe <= b)
    if b != a:
        y[mask1] = (x_universe[mask1] - a) / (b - a)
    # falling slope
    mask2 = (x_universe > b) & (x_universe < c)
    if c != b:
        y[mask2] = (c - x_universe[mask2]) / (c - b)
    # peak
    y[x_universe == b] = 1.0
    return y


# Input MF parameters (same for S.T, S.G, O.H)
input_mf_params = {
    'L': (-2, 0, 5),
    'M': (2.5, 5, 7.5),
    'H': (5, 10, 12),
}

# Output MF parameters
output_mf_params = {
    'VL': (-2, 0, 2.5),
    'L':  (0, 2.5, 5),
    'M':  (2.5, 5, 7.5),
    'H':  (5, 7.5, 10),
    'VH': (7.5, 10, 12),
}

# Compute MFs on universe
input_mfs = {k: trimf(x, v) for k, v in input_mf_params.items()}
output_mfs = {k: trimf(x, v) for k, v in output_mf_params.items()}

# Figure 4 — Membership Functions
fig4, axes4 = plt.subplots(2, 2, figsize=(14, 9))
input_colors = {'L': '#2196F3', 'M': '#FF9800', 'H': '#F44336'}
output_colors = {'VL': '#9C27B0', 'L': '#2196F3', 'M': '#FF9800', 'H': '#4CAF50', 'VH': '#F44336'}

for idx, (title, ax) in enumerate(zip(['S.T', 'S.G', 'O.H'], [axes4[0, 0], axes4[0, 1], axes4[1, 0]])):
    for label, color in input_colors.items():
        ax.plot(x, input_mfs[label], color=color, linewidth=2, label=label)
        ax.fill_between(x, 0, input_mfs[label], alpha=0.1, color=color)
    ax.set_title(f'{title} Membership Functions', fontweight='bold')
    ax.set_xlabel('Value')
    ax.set_ylabel('Membership Degree')
    ax.legend()
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 1.05)
    ax.grid(alpha=0.3)

ax_out = axes4[1, 1]
for label, color in output_colors.items():
    ax_out.plot(x, output_mfs[label], color=color, linewidth=2, label=label)
    ax_out.fill_between(x, 0, output_mfs[label], alpha=0.1, color=color)
ax_out.set_title('Output: GenAI Readiness Level', fontweight='bold')
ax_out.set_xlabel('Value')
ax_out.set_ylabel('Membership Degree')
ax_out.legend()
ax_out.set_xlim(0, 10)
ax_out.set_ylim(0, 1.05)
ax_out.grid(alpha=0.3)

fig4.suptitle('Fuzzy Membership Functions', fontweight='bold', fontsize=14)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}04_membership_functions.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 04_membership_functions.png")

# ============================================================
# SECTION 4: FIS Rules Extraction
# ============================================================

def output_label_from_score(score):
    if score < 2.0:
        return 'VL'
    elif score < 4.0:
        return 'L'
    elif score < 6.0:
        return 'M'
    elif score < 8.0:
        return 'H'
    else:
        return 'VH'


rules = []
for rule_id in sorted(rules_data.keys(), key=lambda r: int(r[1:])):
    rd = rules_data[rule_id]
    avg_score = np.mean(rd['scores'])
    output_score = (avg_score - 1) / 4 * 10
    output_set = output_label_from_score(output_score)
    rules.append({
        'id': rule_id,
        'ST': rd['cond'][0],
        'SG': rd['cond'][1],
        'OH': rd['cond'][2],
        'output_set': output_set,
        'weight': rule_weights[rule_id],
        'avg_score': avg_score,
        'output_score': output_score,
    })

print("\n" + "=" * 60)
print("       FIS RULES EXTRACTION")
print("=" * 60)

rule_df = pd.DataFrame(rules)
rule_df_display = rule_df[['id', 'ST', 'SG', 'OH', 'output_set', 'weight', 'avg_score', 'output_score']]
rule_df_display.columns = ['Rule', 'IF S.T', 'IF S.G', 'IF O.H', 'THEN', 'Weight', 'Avg Score', 'Output [0-10]']
print(rule_df_display.to_string(index=False))

# Figure 5 — Rules Table
fig5, ax5 = plt.subplots(figsize=(14, 10))
ax5.axis('off')

cell_colors_map = {
    'VL': '#FFCDD2',
    'L': '#FFE0B2',
    'M': '#FFF9C4',
    'H': '#C8E6C9',
    'VH': '#A5D6A7',
}

table_data = []
for r in rules:
    table_data.append([
        r['id'], r['ST'], r['SG'], r['OH'],
        r['output_set'], f"{r['weight']:.2f}",
        f"{r['avg_score']:.2f}", f"{r['output_score']:.2f}"
    ])

col_labels = ['Rule', 'IF S.T', 'IF S.G', 'IF O.H', 'THEN Output', 'Weight', 'Avg Score', 'Score [0-10]']

table = ax5.table(cellText=table_data, colLabels=col_labels, loc='center',
                   cellLoc='center', colWidths=[0.08, 0.08, 0.08, 0.08, 0.12, 0.08, 0.1, 0.1])
table.auto_set_font_size(False)
table.set_fontsize(8)
table.scale(1, 1.3)

# Color the THEN column
for i, r in enumerate(rules):
    cell = table[i + 1, 4]
    cell.set_facecolor(cell_colors_map.get(r['output_set'], 'white'))

# Header styling
for j in range(len(col_labels)):
    cell = table[0, j]
    cell.set_facecolor('#37474F')
    cell.set_text_props(color='white', fontweight='bold')

ax5.set_title('FIS Rules Table (27 Rules from 17 Experts)', fontweight='bold', fontsize=13, pad=20)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}05_rules_table.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 05_rules_table.png")

# ============================================================
# SECTION 5: Mamdani FIS Engine
# ============================================================

def fuzzify(crisp_value, mf_params_dict):
    """Compute membership degrees for a crisp input value."""
    result = {}
    for label, params in mf_params_dict.items():
        a, b, c = params
        if crisp_value <= a or crisp_value >= c:
            mu = 0.0
        elif crisp_value == b:
            mu = 1.0
        elif crisp_value < b:
            mu = (crisp_value - a) / (b - a) if b != a else 1.0
        else:
            mu = (c - crisp_value) / (c - b) if c != b else 1.0
        result[label] = max(0.0, mu)
    return result


def mamdani_fis(st_input, sg_input, oh_input, rules, input_mf_params, output_mf_params, output_universe):
    """
    Mamdani FIS engine.
    Returns: (cog_value, aggregated_output_array, active_rules_info)
    """
    # Fuzzification
    mu_st = fuzzify(st_input, input_mf_params)
    mu_sg = fuzzify(sg_input, input_mf_params)
    mu_oh = fuzzify(oh_input, input_mf_params)

    # Aggregated output
    aggregated = np.zeros_like(output_universe, dtype=float)
    active_rules_info = []

    for rule in rules:
        # Firing strength (AND = min)
        firing = min(mu_st[rule['ST']], mu_sg[rule['SG']], mu_oh[rule['OH']])

        # Apply rule weight
        weighted_firing = firing * rule['weight']

        # Implication: clip output MF
        out_mf = trimf(output_universe, output_mf_params[rule['output_set']])
        clipped = np.minimum(weighted_firing, out_mf)

        # Aggregation (max)
        aggregated = np.maximum(aggregated, clipped)

        active_rules_info.append({
            'id': rule['id'],
            'ST_label': rule['ST'],
            'SG_label': rule['SG'],
            'OH_label': rule['OH'],
            'output_set': rule['output_set'],
            'weight': rule['weight'],
            'mu_st': mu_st[rule['ST']],
            'mu_sg': mu_sg[rule['SG']],
            'mu_oh': mu_oh[rule['OH']],
            'firing': firing,
            'weighted_firing': weighted_firing,
            'clipped': clipped,
        })

    # Defuzzification (COG)
    if np.sum(aggregated) == 0:
        cog = 0.0
    else:
        cog = fuzz.defuzz(output_universe, aggregated, 'centroid')

    return cog, aggregated, active_rules_info


# Test with sample input
print("\n" + "=" * 60)
print("       MAMDANI FIS — Sample Input: S.T=5.0, S.G=5.0, O.H=5.0")
print("=" * 60)

cog, aggregated, active_info = mamdani_fis(5.0, 5.0, 5.0, rules, input_mf_params, output_mf_params, x)

# Print fuzzification
print("\nFuzzification:")
mu_st_sample = fuzzify(5.0, input_mf_params)
mu_sg_sample = fuzzify(5.0, input_mf_params)
mu_oh_sample = fuzzify(5.0, input_mf_params)
print(f"  S.T=5.0: L={mu_st_sample['L']:.4f}, M={mu_st_sample['M']:.4f}, H={mu_st_sample['H']:.4f}")
print(f"  S.G=5.0: L={mu_sg_sample['L']:.4f}, M={mu_sg_sample['M']:.4f}, H={mu_sg_sample['H']:.4f}")
print(f"  O.H=5.0: L={mu_oh_sample['L']:.4f}, M={mu_oh_sample['M']:.4f}, H={mu_oh_sample['H']:.4f}")

# Print active rules
active_rules = [r for r in active_info if r['weighted_firing'] > 0.001]
print(f"\nActive rules (firing > 0.001): {len(active_rules)}")
for r in active_rules:
    print(f"  {r['id']}: IF S.T={r['ST_label']} AND S.G={r['SG_label']} AND O.H={r['OH_label']} "
          f"THEN {r['output_set']} | firing={r['firing']:.4f}, w={r['weight']:.2f}, "
          f"weighted={r['weighted_firing']:.4f}")


def readiness_label(cog_val):
    if cog_val < 2:
        return "Very Low"
    elif cog_val < 4:
        return "Low"
    elif cog_val < 6:
        return "Medium"
    elif cog_val < 8:
        return "High"
    else:
        return "Very High"


print(f"\nCOG (Defuzzified): {cog:.4f}")
print(f"Readiness Level: {readiness_label(cog)}")

# ============================================================
# SECTION 6: Simulation — Surface Plots
# ============================================================
print("\n" + "=" * 60)
print("       SIMULATION — Surface Plots")
print("=" * 60)

grid_n = 25
grid_vals = np.linspace(0, 10, grid_n)


def compute_surface(fixed_var, fixed_val, grid_vals, rules, input_mf_params, output_mf_params, x_universe):
    """Compute FIS output surface.
    fixed_var: 'OH', 'SG', or 'ST'
    """
    Z = np.zeros((grid_n, grid_n))
    for i, v1 in enumerate(grid_vals):
        for j, v2 in enumerate(grid_vals):
            if fixed_var == 'OH':
                cog_val, _, _ = mamdani_fis(v1, v2, fixed_val, rules, input_mf_params, output_mf_params, x_universe)
            elif fixed_var == 'SG':
                cog_val, _, _ = mamdani_fis(v1, fixed_val, v2, rules, input_mf_params, output_mf_params, x_universe)
            else:  # ST
                cog_val, _, _ = mamdani_fis(fixed_val, v1, v2, rules, input_mf_params, output_mf_params, x_universe)
            Z[i, j] = cog_val
    return Z


def plot_surface(X, Y, Z, xlabel, ylabel, title, filename):
    fig = plt.figure(figsize=(14, 5))

    # 3D surface
    ax1 = fig.add_subplot(121, projection='3d')
    surf = ax1.plot_surface(X, Y, Z, cmap='viridis', alpha=0.8, edgecolor='none')
    ax1.contour(X, Y, Z, zdir='z', offset=np.min(Z), cmap='viridis', alpha=0.5)
    ax1.set_xlabel(xlabel)
    ax1.set_ylabel(ylabel)
    ax1.set_zlabel('Readiness')
    ax1.set_title(f'Surface: {title}')
    fig.colorbar(surf, ax=ax1, shrink=0.5, pad=0.1)

    # 2D contour
    ax2 = fig.add_subplot(122)
    cp = ax2.contourf(X, Y, Z, levels=20, cmap='viridis')
    plt.colorbar(cp, ax=ax2)
    ax2.set_xlabel(xlabel)
    ax2.set_ylabel(ylabel)
    ax2.set_title(f'Contour: {title}')

    plt.tight_layout()
    plt.savefig(f'{OUTPUT_DIR}{filename}', dpi=150, bbox_inches='tight')
    plt.close()
    print(f"Saved: {filename}")


X_grid, Y_grid = np.meshgrid(grid_vals, grid_vals)

# Scenario A: O.H fixed at 5.0
print("\nComputing Surface A (O.H=5.0 fixed)...")
Z_a = compute_surface('OH', 5.0, grid_vals, rules, input_mf_params, output_mf_params, x)
plot_surface(X_grid, Y_grid, Z_a, 'S.T', 'S.G', 'O.H = 5.0 (fixed)', '06a_surface_OH_fixed.png')

# Scenario B: S.G fixed at 5.0
print("Computing Surface B (S.G=5.0 fixed)...")
Z_b = compute_surface('SG', 5.0, grid_vals, rules, input_mf_params, output_mf_params, x)
plot_surface(X_grid, Y_grid, Z_b, 'S.T', 'O.H', 'S.G = 5.0 (fixed)', '06b_surface_SG_fixed.png')

# Scenario C: S.T fixed at 5.0
print("Computing Surface C (S.T=5.0 fixed)...")
Z_c = compute_surface('ST', 5.0, grid_vals, rules, input_mf_params, output_mf_params, x)
plot_surface(X_grid, Y_grid, Z_c, 'S.G', 'O.H', 'S.T = 5.0 (fixed)', '06c_surface_ST_fixed.png')

# Print numerical tables
for scenario, Z, fixed_name, var1_name, var2_name in [
    ('A', Z_a, 'O.H=5.0', 'S.T', 'S.G'),
    ('B', Z_b, 'S.G=5.0', 'S.T', 'O.H'),
    ('C', Z_c, 'S.T=5.0', 'S.G', 'O.H'),
]:
    print(f"\nScenario {scenario} ({fixed_name} fixed) — Sample values:")
    sample_idx = [0, 6, 12, 18, 24]
    rows = []
    for i in sample_idx:
        for j in sample_idx:
            rows.append({
                var1_name: grid_vals[i],
                var2_name: grid_vals[j],
                'Readiness': Z[i, j],
            })
    df_table = pd.DataFrame(rows)
    print(df_table.to_string(index=False))

# ============================================================
# SECTION 7: Rule Viewer
# ============================================================
print("\n" + "=" * 60)
print("       RULE VIEWER — S.T=5.0, S.G=5.0, O.H=5.0")
print("=" * 60)

st_input, sg_input, oh_input = 5.0, 5.0, 5.0
cog_view, aggregated_view, active_info_view = mamdani_fis(
    st_input, sg_input, oh_input, rules, input_mf_params, output_mf_params, x)

# Filter active rules
active_rules_view = [r for r in active_info_view if r['weighted_firing'] > 0.01]
n_active = len(active_rules_view)

print(f"Active rules for viewer: {n_active}")

fig7, axes7 = plt.subplots(n_active + 1, 4, figsize=(16, 2 * (n_active + 1)))

if n_active + 1 == 1:
    axes7 = axes7.reshape(1, -1)

input_labels = ['L', 'M', 'H']
input_label_colors = {'L': '#2196F3', 'M': '#FF9800', 'H': '#F44336'}

for i, rule in enumerate(active_rules_view):
    # Col 0: S.T
    ax = axes7[i, 0]
    for lbl in input_labels:
        ax.plot(x, trimf(x, input_mf_params[lbl]), color=input_label_colors[lbl], linewidth=1, alpha=0.5)
    # Shade the rule's set
    rule_st_mf = trimf(x, input_mf_params[rule['ST_label']])
    ax.fill_between(x, 0, np.minimum(rule['mu_st'], rule_st_mf), alpha=0.3,
                    color=input_label_colors[rule['ST_label']])
    ax.axvline(st_input, color='red', linewidth=2)
    ax.set_ylim(0, 1.05)
    ax.set_xlim(0, 10)
    ax.set_ylabel(f"{rule['id']}\nw={rule['weight']:.2f}", fontsize=8)

    # Col 1: S.G
    ax = axes7[i, 1]
    for lbl in input_labels:
        ax.plot(x, trimf(x, input_mf_params[lbl]), color=input_label_colors[lbl], linewidth=1, alpha=0.5)
    rule_sg_mf = trimf(x, input_mf_params[rule['SG_label']])
    ax.fill_between(x, 0, np.minimum(rule['mu_sg'], rule_sg_mf), alpha=0.3,
                    color=input_label_colors[rule['SG_label']])
    ax.axvline(sg_input, color='red', linewidth=2)
    ax.set_ylim(0, 1.05)
    ax.set_xlim(0, 10)

    # Col 2: O.H
    ax = axes7[i, 2]
    for lbl in input_labels:
        ax.plot(x, trimf(x, input_mf_params[lbl]), color=input_label_colors[lbl], linewidth=1, alpha=0.5)
    rule_oh_mf = trimf(x, input_mf_params[rule['OH_label']])
    ax.fill_between(x, 0, np.minimum(rule['mu_oh'], rule_oh_mf), alpha=0.3,
                    color=input_label_colors[rule['OH_label']])
    ax.axvline(oh_input, color='red', linewidth=2)
    ax.set_ylim(0, 1.05)
    ax.set_xlim(0, 10)

    # Col 3: Output — clipped MF
    ax = axes7[i, 3]
    ax.fill_between(x, 0, rule['clipped'], alpha=0.5, color='gold')
    ax.axhline(rule['weighted_firing'], color='blue', linestyle='--', linewidth=1)
    ax.set_ylim(0, 1.05)
    ax.set_xlim(0, 10)
    ax.set_ylabel(f"f={rule['weighted_firing']:.3f}", fontsize=7, rotation=0, labelpad=35)

# Last row: aggregated output + COG
axes7[-1, 0].axis('off')
axes7[-1, 1].axis('off')
axes7[-1, 2].axis('off')
ax_agg = axes7[-1, 3]
ax_agg.fill_between(x, 0, aggregated_view, alpha=0.6, color='orange')
ax_agg.axvline(cog_view, color='red', linewidth=2.5, label=f'COG={cog_view:.3f}')
ax_agg.legend(fontsize=8)
ax_agg.set_ylim(0, 1.05)
ax_agg.set_xlim(0, 10)
ax_agg.set_ylabel('Aggregated', fontsize=8)

# Column headers
axes7[0, 0].set_title('S.T', fontsize=10, fontweight='bold')
axes7[0, 1].set_title('S.G', fontsize=10, fontweight='bold')
axes7[0, 2].set_title('O.H', fontsize=10, fontweight='bold')
axes7[0, 3].set_title('Output', fontsize=10, fontweight='bold')

fig7.suptitle(f'Rule Viewer \u2014 Input: S.T={st_input}, S.G={sg_input}, O.H={oh_input}',
              fontsize=12, fontweight='bold')
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}07_rule_viewer.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 07_rule_viewer.png")

# ============================================================
# SECTION 8: Summary Dashboard + Print Results
# ============================================================

# Figure 8 — Summary Dashboard
fig8, axes8 = plt.subplots(2, 2, figsize=(14, 10))

# Top-left: AHP Weights Bar
ax = axes8[0, 0]
bars = ax.bar(dim_names, W_normalized, color=colors_ahp, width=0.5, edgecolor='black')
for bar, w in zip(bars, W_normalized):
    ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.005,
            f'{w*100:.1f}%', ha='center', va='bottom', fontweight='bold', fontsize=10)
ax.set_title('Fuzzy AHP Weights', fontweight='bold')
ax.set_ylim(0, max(W_normalized) * 1.25)
ax.grid(axis='y', alpha=0.3)

# Top-right: Rule output distribution
ax = axes8[0, 1]
output_counts = {'VL': 0, 'L': 0, 'M': 0, 'H': 0, 'VH': 0}
for r in rules:
    output_counts[r['output_set']] += 1
labels_dist = list(output_counts.keys())
counts_dist = list(output_counts.values())
dist_colors = [cell_colors_map[k] for k in labels_dist]
bars_dist = ax.bar(labels_dist, counts_dist, color=dist_colors, edgecolor='black')
for bar, c in zip(bars_dist, counts_dist):
    ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.1,
            str(c), ha='center', va='bottom', fontweight='bold')
ax.set_title('Rules Output Distribution (27 Rules)', fontweight='bold')
ax.set_ylabel('Count')
ax.grid(axis='y', alpha=0.3)

# Bottom-left: Aggregated output + COG
ax = axes8[1, 0]
ax.fill_between(x, 0, aggregated_view, alpha=0.6, color='orange', label='Aggregated Output')
ax.axvline(cog_view, color='red', linewidth=2.5, label=f'COG = {cog_view:.3f}')
ax.axhline(0.5, color='gray', linestyle='--', linewidth=1, alpha=0.5, label='0.5 threshold')
ax.set_title('Aggregated FIS Output', fontweight='bold')
ax.set_xlabel('Readiness Value')
ax.set_ylabel('Membership Degree')
ax.set_xlim(0, 10)
ax.legend(fontsize=9)
ax.grid(alpha=0.3)

# Bottom-right: Readiness Level Gauge
ax = axes8[1, 1]
ax.axis('off')

level = readiness_label(cog_view)
gauge_colors = {'Very Low': '#F44336', 'Low': '#FF9800', 'Medium': '#FFC107',
                'High': '#8BC34A', 'Very High': '#4CAF50'}

# Draw gauge bar
ranges = [(0, 2, 'Very Low'), (2, 4, 'Low'), (4, 6, 'Medium'), (6, 8, 'High'), (8, 10, 'Very High')]
gauge_clrs = ['#F44336', '#FF9800', '#FFC107', '#8BC34A', '#4CAF50']
for (start, end, lbl), gc in zip(ranges, gauge_clrs):
    ax.barh(0, end - start, left=start, height=0.5, color=gc, edgecolor='black', linewidth=0.5)
    ax.text((start + end) / 2, 0, lbl, ha='center', va='center', fontsize=7, fontweight='bold')

# Arrow marker for COG
ax.annotate('', xy=(cog_view, -0.35), xytext=(cog_view, -0.6),
            arrowprops=dict(arrowstyle='->', color='red', lw=3))
ax.text(cog_view, -0.75, f'COG={cog_view:.3f}\n{level}', ha='center', va='top',
        fontsize=11, fontweight='bold', color='red')

ax.set_xlim(-0.5, 10.5)
ax.set_ylim(-1.2, 0.8)
ax.set_title('Readiness Level Gauge', fontweight='bold')

fig8.suptitle('Summary Dashboard', fontweight='bold', fontsize=14)
plt.tight_layout()
plt.savefig(f'{OUTPUT_DIR}08_summary.png', dpi=150, bbox_inches='tight')
plt.close()
print("Saved: 08_summary.png")

# ============================================================
# FINAL PRINT SUMMARY
# ============================================================

output_dist_str = ', '.join([f'{k}={v}' for k, v in output_counts.items()])
n_active_final = len([r for r in active_info_view if r['weighted_firing'] > 0.01])

print("\n" + "=" * 60)
print("          FUZZY EXPERT SYSTEM \u2014 FINAL RESULTS")
print("=" * 60)
print()
print("[FUZZY AHP \u2014 Chang's Extent Analysis]")
print(f"  S.T weight : {W_ST*100:.2f}%")
print(f"  S.G weight : {W_SG*100:.2f}%")
print(f"  O.H weight : {W_OH*100:.2f}%")
print()
print("[FIS RULES]")
print(f"  Total rules         : 27")
print(f"  Active rules (>0.01): {n_active_final}")
print(f"  Rule output dist    : {output_dist_str}")
print()
print("[SAMPLE INPUT: S.T=5.0, S.G=5.0, O.H=5.0]")
print(f"  COG (Defuzzified)   : {cog_view:.3f}")
print(f"  Readiness Level     : {readiness_label(cog_view)}")
print()
print("[SAVED FIGURES]")
for fname in ['01_ahp_weights.png', '02_ahp_tfn_matrix.png', '03_ahp_radar.png',
              '04_membership_functions.png', '05_rules_table.png',
              '06a_surface_OH_fixed.png', '06b_surface_SG_fixed.png', '06c_surface_ST_fixed.png',
              '07_rule_viewer.png', '08_summary.png']:
    print(f"  {fname}")
print("=" * 60)
