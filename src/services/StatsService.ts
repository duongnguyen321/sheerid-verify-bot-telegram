import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { StatsData, OrgStats } from '../types';

/**
 * Stats Service - Tracks success rates by organization
 * Persists data to JSON file for weighted selection improvement
 */
export class StatsService {
  private filePath: string;
  private data: StatsData;
  
  constructor(filePath?: string) {
    this.filePath = filePath || join(process.cwd(), 'stats.json');
    this.data = this.load();
  }
  
  /**
   * Load stats from file
   */
  private load(): StatsData {
    if (existsSync(this.filePath)) {
      try {
        const content = readFileSync(this.filePath, 'utf-8');
        return JSON.parse(content);
      } catch {
        // File exists but is corrupted
      }
    }
    return { total: 0, success: 0, failed: 0, orgs: {} };
  }
  
  /**
   * Save stats to file
   */
  private save(): void {
    try {
      writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Failed to save stats:', error);
    }
  }
  
  /**
   * Record a verification attempt result
   */
  record(org: string, success: boolean): void {
    this.data.total++;
    if (success) {
      this.data.success++;
    } else {
      this.data.failed++;
    }
    
    if (!this.data.orgs[org]) {
      this.data.orgs[org] = { success: 0, failed: 0 };
    }
    
    if (success) {
      this.data.orgs[org].success++;
    } else {
      this.data.orgs[org].failed++;
    }
    
    this.save();
  }
  
  /**
   * Get success rate for an organization (0-100)
   * Returns 50 if no data exists for the organization
   */
  getRate(org?: string): number {
    if (org) {
      const orgData = this.data.orgs[org];
      if (!orgData) return 50;
      
      const total = orgData.success + orgData.failed;
      if (total === 0) return 50;
      
      return (orgData.success / total) * 100;
    }
    
    // Overall rate
    if (this.data.total === 0) return 0;
    return (this.data.success / this.data.total) * 100;
  }
  
  /**
   * Get all success rates as a map (for weighted selection)
   */
  getAllRates(): Record<string, number> {
    const rates: Record<string, number> = {};
    for (const org of Object.keys(this.data.orgs)) {
      rates[org] = this.getRate(org);
    }
    return rates;
  }
  
  /**
   * Get stats summary
   */
  getSummary(): { total: number; success: number; failed: number; rate: number } {
    return {
      total: this.data.total,
      success: this.data.success,
      failed: this.data.failed,
      rate: this.getRate(),
    };
  }
  
  /**
   * Print stats to console
   */
  printStats(): void {
    console.log('\n📊 Statistics:');
    console.log(`   Total: ${this.data.total} | ✅ ${this.data.success} | ❌ ${this.data.failed}`);
    if (this.data.total > 0) {
      console.log(`   Success Rate: ${this.getRate().toFixed(1)}%`);
    }
  }
  
  /**
   * Get top performing organizations
   */
  getTopOrgs(limit = 5): Array<{ name: string; rate: number; total: number }> {
    const results: Array<{ name: string; rate: number; total: number }> = [];
    
    for (const [name, stats] of Object.entries(this.data.orgs)) {
      const total = stats.success + stats.failed;
      if (total >= 3) {  // Minimum sample size
        results.push({
          name,
          rate: this.getRate(name),
          total,
        });
      }
    }
    
    return results
      .sort((a, b) => b.rate - a.rate)
      .slice(0, limit);
  }
  
  /**
   * Reset all stats
   */
  reset(): void {
    this.data = { total: 0, success: 0, failed: 0, orgs: {} };
    this.save();
  }
}

// Singleton instance
export const stats = new StatsService();
