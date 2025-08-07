
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { getQuotaSummary } from '../handlers/get_quota_summary';

describe('getQuotaSummary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty summary when no employees exist', async () => {
    const result = await getQuotaSummary();

    expect(result).toHaveLength(7); // All 7 grades should be included
    
    // Check that all grades are present with zero values
    const gradeG7 = result.find(s => s.grade === 'G7');
    expect(gradeG7).toBeDefined();
    expect(gradeG7!.monthly_quota).toBe(24);
    expect(gradeG7!.total_employees).toBe(0);
    expect(gradeG7!.total_used_this_month).toBe(0);
    expect(gradeG7!.total_remaining).toBe(0);

    const gradeG10 = result.find(s => s.grade === 'G10');
    expect(gradeG10).toBeDefined();
    expect(gradeG10!.monthly_quota).toBe(10);
    expect(gradeG10!.total_employees).toBe(0);
  });

  it('should calculate correct summary with employees and no pickups', async () => {
    // Create test employees
    await db.insert(employeesTable).values([
      { id: 'EMP001', name: 'John Doe', department: 'IT', grade: 'G7', location: 'Building A' },
      { id: 'EMP002', name: 'Jane Smith', department: 'HR', grade: 'G7', location: 'Building B' },
      { id: 'EMP003', name: 'Bob Wilson', department: 'Finance', grade: 'G10', location: 'Building C' }
    ]).execute();

    const result = await getQuotaSummary();

    // Check G7 summary
    const gradeG7 = result.find(s => s.grade === 'G7');
    expect(gradeG7).toBeDefined();
    expect(gradeG7!.monthly_quota).toBe(24);
    expect(gradeG7!.total_employees).toBe(2);
    expect(gradeG7!.total_used_this_month).toBe(0);
    expect(gradeG7!.total_remaining).toBe(48); // 2 employees × 24 quota

    // Check G10 summary
    const gradeG10 = result.find(s => s.grade === 'G10');
    expect(gradeG10).toBeDefined();
    expect(gradeG10!.monthly_quota).toBe(10);
    expect(gradeG10!.total_employees).toBe(1);
    expect(gradeG10!.total_used_this_month).toBe(0);
    expect(gradeG10!.total_remaining).toBe(10); // 1 employee × 10 quota
  });

  it('should calculate correct summary with employees and current month pickups', async () => {
    // Create test employees
    await db.insert(employeesTable).values([
      { id: 'EMP001', name: 'John Doe', department: 'IT', grade: 'G7', location: 'Building A' },
      { id: 'EMP002', name: 'Jane Smith', department: 'HR', grade: 'G8', location: 'Building B' },
      { id: 'EMP003', name: 'Bob Wilson', department: 'Finance', grade: 'G10', location: 'Building C' }
    ]).execute();

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Create current month pickups
    await db.insert(gallonPickupsTable).values([
      { employee_id: 'EMP001', quantity: 5, month: currentMonth, year: currentYear },
      { employee_id: 'EMP001', quantity: 3, month: currentMonth, year: currentYear },
      { employee_id: 'EMP002', quantity: 10, month: currentMonth, year: currentYear },
      { employee_id: 'EMP003', quantity: 7, month: currentMonth, year: currentYear }
    ]).execute();

    const result = await getQuotaSummary();

    // Check G7 summary (1 employee, 8 gallons used)
    const gradeG7 = result.find(s => s.grade === 'G7');
    expect(gradeG7).toBeDefined();
    expect(gradeG7!.monthly_quota).toBe(24);
    expect(gradeG7!.total_employees).toBe(1);
    expect(gradeG7!.total_used_this_month).toBe(8); // 5 + 3
    expect(gradeG7!.total_remaining).toBe(16); // 24 - 8

    // Check G8 summary (1 employee, 10 gallons used)
    const gradeG8 = result.find(s => s.grade === 'G8');
    expect(gradeG8).toBeDefined();
    expect(gradeG8!.monthly_quota).toBe(24);
    expect(gradeG8!.total_employees).toBe(1);
    expect(gradeG8!.total_used_this_month).toBe(10);
    expect(gradeG8!.total_remaining).toBe(14); // 24 - 10

    // Check G10 summary (1 employee, 7 gallons used)
    const gradeG10 = result.find(s => s.grade === 'G10');
    expect(gradeG10).toBeDefined();
    expect(gradeG10!.monthly_quota).toBe(10);
    expect(gradeG10!.total_employees).toBe(1);
    expect(gradeG10!.total_used_this_month).toBe(7);
    expect(gradeG10!.total_remaining).toBe(3); // 10 - 7
  });

  it('should ignore pickups from previous months', async () => {
    // Create test employee
    await db.insert(employeesTable).values({
      id: 'EMP001', name: 'John Doe', department: 'IT', grade: 'G7', location: 'Building A'
    }).execute();

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // Create pickups for different months
    await db.insert(gallonPickupsTable).values([
      { employee_id: 'EMP001', quantity: 5, month: currentMonth, year: currentYear }, // Current month
      { employee_id: 'EMP001', quantity: 10, month: previousMonth, year: previousYear }, // Previous month
    ]).execute();

    const result = await getQuotaSummary();

    const gradeG7 = result.find(s => s.grade === 'G7');
    expect(gradeG7).toBeDefined();
    expect(gradeG7!.total_used_this_month).toBe(5); // Only current month pickup
    expect(gradeG7!.total_remaining).toBe(19); // 24 - 5
  });

  it('should handle over-quota usage correctly', async () => {
    // Create test employee
    await db.insert(employeesTable).values({
      id: 'EMP001', name: 'John Doe', department: 'IT', grade: 'G11', location: 'Building A'
    }).execute();

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Create pickup that exceeds quota (G11 has 7 gallon quota)
    await db.insert(gallonPickupsTable).values({
      employee_id: 'EMP001', quantity: 10, month: currentMonth, year: currentYear
    }).execute();

    const result = await getQuotaSummary();

    const gradeG11 = result.find(s => s.grade === 'G11');
    expect(gradeG11).toBeDefined();
    expect(gradeG11!.monthly_quota).toBe(7);
    expect(gradeG11!.total_employees).toBe(1);
    expect(gradeG11!.total_used_this_month).toBe(10);
    expect(gradeG11!.total_remaining).toBe(0); // Should be 0, not negative
  });
});
