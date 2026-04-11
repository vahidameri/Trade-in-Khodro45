"""
Fuzzy AHP weight calculation for three criteria (ST, SG, OH)
============================================================

This script implements the Buckley-style Fuzzy Analytic Hierarchy Process
(Fuzzy AHP) using Triangular Fuzzy Numbers (TFN) derived from Saaty's
1-9 scale. It aggregates the pairwise comparison judgements of 17 experts
using the geometric mean, computes normalized crisp weights via COA
defuzzification, and reports the Consistency Ratio (CR).

Dependencies:
    numpy, scikit-fuzzy (used for COA defuzzification of TFNs)

Run:
    python scripts/fuzzy_ahp_weights.py
"""

from __future__ import annotations

import numpy as np
import skfuzzy as fuzz

# ---------------------------------------------------------------------------
# Criteria and Saaty -> TFN mapping
# ---------------------------------------------------------------------------
CRITERIA = ["ST", "SG", "OH"]
N = len(CRITERIA)

# Triangular Fuzzy Numbers for Saaty's 1-9 scale (Buckley, 1985).
# Each entry maps an integer judgement to a (l, m, u) triangular fuzzy number.
SAATY_TFN: dict[int, tuple[float, float, float]] = {
    1: (1.0, 1.0, 1.0),
    2: (1.0, 2.0, 3.0),
    3: (2.0, 3.0, 4.0),
    4: (3.0, 4.0, 5.0),
    5: (4.0, 5.0, 6.0),
    6: (5.0, 6.0, 7.0),
    7: (6.0, 7.0, 8.0),
    8: (7.0, 8.0, 9.0),
    9: (9.0, 9.0, 9.0),
}


def tfn(value: int) -> tuple[float, float, float]:
    return SAATY_TFN[value]


def reciprocal(t: tuple[float, float, float]) -> tuple[float, float, float]:
    """Reciprocal of a TFN: 1 / (l, m, u) = (1/u, 1/m, 1/l)."""
    l, m, u = t
    return (1.0 / u, 1.0 / m, 1.0 / l)


# ---------------------------------------------------------------------------
# Expert pairwise comparison data
# ---------------------------------------------------------------------------
# Each row is one expert: (value, preferred) triples for
#   ST vs SG, ST vs OH, SG vs OH
EXPERTS: list[tuple[int, str, int, str, int, str]] = [
    (3, "SG", 5, "OH", 3, "OH"),
    (7, "ST", 5, "ST", 3, "SG"),
    (9, "ST", 7, "ST", 3, "SG"),
    (7, "SG", 3, "OH", 5, "SG"),
    (5, "ST", 7, "ST", 3, "SG"),
    (2, "SG", 5, "OH", 3, "OH"),
    (5, "SG", 3, "OH", 3, "SG"),
    (7, "ST", 5, "ST", 2, "SG"),
    (3, "SG", 7, "OH", 5, "OH"),
    (6, "SG", 2, "OH", 4, "SG"),
    (4, "ST", 5, "ST", 3, "SG"),
    (2, "SG", 6, "OH", 4, "OH"),
    (4, "SG", 6, "OH", 2, "SG"),
    (5, "SG", 7, "OH", 3, "SG"),
    (6, "ST", 4, "ST", 3, "SG"),
    (5, "ST", 6, "ST", 2, "SG"),
    (3, "SG", 8, "OH", 6, "OH"),
]


def directed_tfn(value: int, preferred: str, row: str, col: str) -> tuple:
    """TFN for the (row, col) cell, inverting if the preferred criterion
    is the column criterion."""
    base = tfn(value)
    if preferred == row:
        return base
    if preferred == col:
        return reciprocal(base)
    raise ValueError(f"Preferred '{preferred}' is not in ({row}, {col})")


def build_expert_matrix(expert: tuple) -> np.ndarray:
    """Build a 3x3 fuzzy pairwise comparison matrix for one expert.

    Returns an array with shape (3, 3, 3); the last axis holds (l, m, u).
    """
    (st_sg_v, st_sg_p, st_oh_v, st_oh_p, sg_oh_v, sg_oh_p) = expert

    M = np.ones((N, N, 3), dtype=float)  # diagonal defaults to (1, 1, 1)

    st_sg = directed_tfn(st_sg_v, st_sg_p, "ST", "SG")
    st_oh = directed_tfn(st_oh_v, st_oh_p, "ST", "OH")
    sg_oh = directed_tfn(sg_oh_v, sg_oh_p, "SG", "OH")

    M[0, 1] = st_sg
    M[1, 0] = reciprocal(st_sg)
    M[0, 2] = st_oh
    M[2, 0] = reciprocal(st_oh)
    M[1, 2] = sg_oh
    M[2, 1] = reciprocal(sg_oh)
    return M


# ---------------------------------------------------------------------------
# Fuzzy AHP core computations
# ---------------------------------------------------------------------------
def aggregate_geometric_mean(all_matrices: np.ndarray) -> np.ndarray:
    """Geometric mean aggregation of K expert TFN matrices.

    Input shape : (K, n, n, 3)
    Output shape: (n, n, 3)
    """
    return np.exp(np.log(all_matrices).mean(axis=0))


def buckley_fuzzy_weights(agg: np.ndarray) -> np.ndarray:
    """Buckley's fuzzy geometric mean method.

    r_i  = ( prod_j a_ij )^(1/n)             (row geometric mean TFN)
    w_i  = r_i (x) ( sum_k r_k )^(-1)        (fuzzy weights)

    Returns an array of shape (n, 3) with TFNs for each criterion weight.
    """
    n = agg.shape[0]
    # Row-wise TFN geometric mean across columns
    row_geo = np.exp(np.log(agg).mean(axis=1))  # (n, 3)

    # Sum of TFNs across rows (component-wise)
    sum_r = row_geo.sum(axis=0)                 # (3,)

    # Reciprocal of a TFN: (1/u, 1/m, 1/l)
    inv_sum = np.array([1.0 / sum_r[2], 1.0 / sum_r[1], 1.0 / sum_r[0]])

    # Element-wise TFN multiplication
    return row_geo * inv_sum


def defuzzify_tfn_coa(t: np.ndarray) -> float:
    """Centroid (Center-of-Area) defuzzification of a TFN.

    Uses scikit-fuzzy's `defuzz` on a dense membership function built from
    the TFN (l, m, u). This is equivalent to the closed-form (l + m + u) / 3
    for a symmetric/asymmetric triangle but showcases the scikit-fuzzy API.
    """
    l, m, u = float(t[0]), float(t[1]), float(t[2])
    if l == m == u:
        return l
    x = np.linspace(l, u, 1001)
    mf = fuzz.trimf(x, [l, m, u])
    return float(fuzz.defuzz(x, mf, "centroid"))


def consistency_ratio(crisp_matrix: np.ndarray) -> tuple[float, float, float]:
    """Compute (lambda_max, CI, CR) for a crisp pairwise comparison matrix."""
    eigvals = np.linalg.eigvals(crisp_matrix)
    lambda_max = float(np.max(eigvals.real))
    n = crisp_matrix.shape[0]
    CI = (lambda_max - n) / (n - 1)
    RI_TABLE = {
        1: 0.00, 2: 0.00, 3: 0.58, 4: 0.90, 5: 1.12,
        6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45, 10: 1.49,
    }
    RI = RI_TABLE[n]
    CR = CI / RI if RI > 0 else 0.0
    return lambda_max, CI, CR


# ---------------------------------------------------------------------------
# Reporting helpers
# ---------------------------------------------------------------------------
def fmt_tfn(t) -> str:
    return f"({t[0]:6.3f}, {t[1]:6.3f}, {t[2]:6.3f})"


def print_fuzzy_matrix(title: str, M: np.ndarray) -> None:
    print(title)
    print("-" * len(title))
    header = " " * 6 + "  ".join(f"{c:^24}" for c in CRITERIA)
    print(header)
    for i, row in enumerate(CRITERIA):
        cells = "  ".join(fmt_tfn(M[i, j]) for j in range(N))
        print(f"{row:<4}  {cells}")
    print()


def print_crisp_matrix(title: str, M: np.ndarray) -> None:
    print(title)
    print("-" * len(title))
    header = " " * 6 + "  ".join(f"{c:^8}" for c in CRITERIA)
    print(header)
    for i, row in enumerate(CRITERIA):
        cells = "  ".join(f"{M[i, j]:8.4f}" for j in range(N))
        print(f"{row:<4}  {cells}")
    print()


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main() -> None:
    # 1. Build one fuzzy matrix per expert.
    expert_matrices = np.array([build_expert_matrix(e) for e in EXPERTS])
    print(f"Built fuzzy pairwise matrices for {len(EXPERTS)} experts "
          f"(shape = {expert_matrices.shape}).\n")

    # 2. Aggregate with geometric mean across experts.
    agg = aggregate_geometric_mean(expert_matrices)
    print_fuzzy_matrix("Aggregated fuzzy pairwise comparison matrix "
                       "(geometric mean over 17 experts)", agg)

    # 3. Buckley's fuzzy weights.
    fuzzy_w = buckley_fuzzy_weights(agg)
    print("Fuzzy weights (Buckley method)")
    print("-" * 30)
    for c, fw in zip(CRITERIA, fuzzy_w):
        print(f"  w~_{c} = {fmt_tfn(fw)}")
    print()

    # 4. Defuzzify (COA via scikit-fuzzy) and normalize.
    crisp_w = np.array([defuzzify_tfn_coa(fw) for fw in fuzzy_w])
    norm_w = crisp_w / crisp_w.sum()

    print("Final normalized crisp weights")
    print("-" * 30)
    for c, w in zip(CRITERIA, norm_w):
        print(f"  {c}: {w:.4f}   ({w * 100:5.2f}%)")
    print()

    # 5. Consistency Ratio on the defuzzified aggregated matrix.
    crisp_matrix = np.array([[defuzzify_tfn_coa(agg[i, j]) for j in range(N)]
                             for i in range(N)])
    print_crisp_matrix("Defuzzified aggregated pairwise matrix", crisp_matrix)

    lambda_max, CI, CR = consistency_ratio(crisp_matrix)
    print("Consistency check")
    print("-" * 30)
    print(f"  lambda_max = {lambda_max:.4f}")
    print(f"  CI         = {CI:.4f}")
    print(f"  RI (n={N})  = 0.58")
    print(f"  CR         = {CR:.4f}")
    verdict = "CONSISTENT (CR < 0.10)" if CR < 0.10 else "NOT consistent (CR >= 0.10)"
    print(f"  Verdict    = {verdict}")


if __name__ == "__main__":
    main()
