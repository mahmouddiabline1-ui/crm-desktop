import type { CalculatorSubmission } from "../../drizzle/schema";

/**
 * Calculate lead score (0-100) based on multiple criteria
 * 
 * Scoring criteria:
 * - Salary (0-30 points): Higher salary = better score
 * - Age (0-20 points): Ideal age range (25-45) gets higher score
 * - Financing amount (0-20 points): Reasonable amount relative to salary
 * - Commitments (0-15 points): Lower commitments = better score
 * - UTM source (0-15 points): Quality of traffic source
 */
export function calculateLeadScore(submission: Partial<CalculatorSubmission>): number {
  let score = 0;

  // 1. Salary Score (0-30 points)
  if (submission.salary) {
    if (submission.salary >= 20000) {
      score += 30;
    } else if (submission.salary >= 15000) {
      score += 25;
    } else if (submission.salary >= 10000) {
      score += 20;
    } else if (submission.salary >= 7000) {
      score += 15;
    } else if (submission.salary >= 5000) {
      score += 10;
    } else {
      score += 5;
    }
  }

  // 2. Age Score (0-20 points)
  if (submission.age) {
    if (submission.age >= 25 && submission.age <= 35) {
      score += 20; // Ideal age range
    } else if (submission.age >= 36 && submission.age <= 45) {
      score += 15;
    } else if (submission.age >= 22 && submission.age <= 24) {
      score += 12;
    } else if (submission.age >= 46 && submission.age <= 55) {
      score += 10;
    } else {
      score += 5;
    }
  }

  // 3. Financing Amount Score (0-20 points)
  // Check if financing amount is reasonable relative to salary
  if (submission.salary && submission.financingAmount) {
    const ratio = submission.financingAmount / (submission.salary * 12);
    if (ratio <= 4) {
      score += 20; // Very reasonable
    } else if (ratio <= 5) {
      score += 15;
    } else if (ratio <= 6) {
      score += 10;
    } else if (ratio <= 7) {
      score += 5;
    } else {
      score += 2; // High risk
    }
  }

  // 4. Commitments Score (0-15 points)
  // Lower commitments = better score
  const commitment1 = submission.commitment1Amount || 0;
  const commitment2 = submission.commitment2Amount || 0;
  const totalCommitments = commitment1 + commitment2;
  
  if (submission.salary) {
    const commitmentRatio = totalCommitments / submission.salary;
    if (commitmentRatio === 0) {
      score += 15; // No commitments
    } else if (commitmentRatio < 0.2) {
      score += 12; // Low commitments
    } else if (commitmentRatio < 0.35) {
      score += 8; // Moderate commitments
    } else if (commitmentRatio < 0.5) {
      score += 4; // High commitments
    } else {
      score += 1; // Very high commitments
    }
  }

  // 5. UTM Source Score (0-15 points)
  // Quality of traffic source
  if (submission.utmSource) {
    const source = submission.utmSource.toLowerCase();
    if (source === "google" || source === "linkedin") {
      score += 15; // High-quality sources
    } else if (source === "facebook" || source === "instagram") {
      score += 10;
    } else if (source === "twitter" || source === "snapchat") {
      score += 8;
    } else if (source === "email" || source === "referral") {
      score += 12;
    } else {
      score += 5; // Other sources
    }
  } else {
    score += 7; // Direct traffic (no UTM)
  }

  // Ensure score is between 0 and 100
  return Math.min(100, Math.max(0, score));
}

/**
 * Get lead category based on score
 */
export function getLeadCategory(score: number): "hot" | "warm" | "cold" {
  if (score >= 80) return "hot";
  if (score >= 50) return "warm";
  return "cold";
}

/**
 * Get lead category color
 */
export function getLeadCategoryColor(score: number): string {
  const category = getLeadCategory(score);
  if (category === "hot") return "#ef4444"; // red-500
  if (category === "warm") return "#f59e0b"; // amber-500
  return "#3b82f6"; // blue-500
}

/**
 * Get lead category label in Arabic
 */
export function getLeadCategoryLabel(score: number): string {
  const category = getLeadCategory(score);
  if (category === "hot") return "ساخن";
  if (category === "warm") return "دافئ";
  return "بارد";
}
