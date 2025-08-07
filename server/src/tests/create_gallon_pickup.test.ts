
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type CreateGallonPickupInput } from '../schema';
import { createGallonPickup } from '../handlers/create_gallon_pickup';
import { eq, and } from 'drizzle-orm';

// Test employee data
const testEmployee = {
  id: 'EMP001',
  name: 'John Doe',
  department: 'IT',
  grade: 'G9' as const,
  location: 'Building A'
};

const testInput: CreateGallonPickupInput = {
  employee_id: 'EMP001',
  quantity: 2
};

describe('createGallonPickup', () => {
  beforeEach(async () => {
    await createDB();
    
    // Create test employee
    await db.insert(employeesTable)
      .values(testEmployee)
      .execute();
  });
  
  afterEach(resetDB);

  it('should create a gallon pickup record', async () => {
    const result = await createGallonPickup(testInput);

    // Verify basic fields
    expect(result.employee_id).toEqual('EMP001');
    expect(result.quantity).toEqual(2);
    expect(result.pickup_date).toBeInstanceOf(Date);
    expect(result.month).toEqual(new Date().getMonth() + 1);
    expect(result.year).toEqual(new Date().getFullYear());
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save pickup to database', async () => {
    const result = await createGallonPickup(testInput);

    // Verify record exists in database
    const pickups = await db.select()
      .from(gallonPickupsTable)
      .where(eq(gallonPickupsTable.id, result.id))
      .execute();

    expect(pickups).toHaveLength(1);
    expect(pickups[0].employee_id).toEqual('EMP001');
    expect(pickups[0].quantity).toEqual(2);
    expect(pickups[0].pickup_date).toBeInstanceOf(Date);
  });

  it('should set month and year automatically', async () => {
    const result = await createGallonPickup(testInput);
    
    const currentDate = new Date();
    const expectedMonth = currentDate.getMonth() + 1;
    const expectedYear = currentDate.getFullYear();

    expect(result.month).toEqual(expectedMonth);
    expect(result.year).toEqual(expectedYear);
  });

  it('should throw error for non-existent employee', async () => {
    const invalidInput: CreateGallonPickupInput = {
      employee_id: 'INVALID',
      quantity: 1
    };

    await expect(createGallonPickup(invalidInput)).rejects.toThrow(/Employee with ID INVALID not found/i);
  });

  it('should enforce quota limits for G9 employee', async () => {
    // G9 employees have quota of 3 gallons per month
    // First pickup should succeed
    await createGallonPickup({ employee_id: 'EMP001', quantity: 2 });

    // Second pickup of 2 should fail (total would be 4, exceeds quota of 3)
    await expect(createGallonPickup({ employee_id: 'EMP001', quantity: 2 }))
      .rejects.toThrow(/Insufficient quota. Requested: 2, Available: 1/i);

    // But pickup of 1 should succeed
    const result = await createGallonPickup({ employee_id: 'EMP001', quantity: 1 });
    expect(result.quantity).toEqual(1);
  });

  it('should track quota usage per month correctly', async () => {
    // Create pickup in current month
    await createGallonPickup({ employee_id: 'EMP001', quantity: 2 });

    // Manually create pickup for different month to test isolation
    const pastDate = new Date();
    pastDate.setMonth(pastDate.getMonth() - 1);
    const pastMonth = pastDate.getMonth() + 1;
    const pastYear = pastDate.getFullYear();

    await db.insert(gallonPickupsTable)
      .values({
        employee_id: 'EMP001',
        quantity: 3,
        pickup_date: pastDate,
        month: pastMonth,
        year: pastYear
      })
      .execute();

    // Should still be able to pickup 1 more in current month (quota is per month)
    const result = await createGallonPickup({ employee_id: 'EMP001', quantity: 1 });
    expect(result.quantity).toEqual(1);
  });

  it('should handle different grade quotas correctly', async () => {
    // Create G7 employee (quota: 2)
    const g7Employee = {
      id: 'EMP002',
      name: 'Jane Smith',
      department: 'HR',
      grade: 'G7' as const,
      location: 'Building B'
    };

    await db.insert(employeesTable)
      .values(g7Employee)
      .execute();

    // Should be able to pickup 2
    await createGallonPickup({ employee_id: 'EMP002', quantity: 2 });

    // Should not be able to pickup any more
    await expect(createGallonPickup({ employee_id: 'EMP002', quantity: 1 }))
      .rejects.toThrow(/Insufficient quota. Requested: 1, Available: 0/i);
  });

  it('should handle quota calculation with multiple existing pickups', async () => {
    // Make several small pickups
    await createGallonPickup({ employee_id: 'EMP001', quantity: 1 });
    await createGallonPickup({ employee_id: 'EMP001', quantity: 1 });

    // Should have 1 remaining (G9 quota is 3)
    const result = await createGallonPickup({ employee_id: 'EMP001', quantity: 1 });
    expect(result.quantity).toEqual(1);

    // Now should be at quota limit
    await expect(createGallonPickup({ employee_id: 'EMP001', quantity: 1 }))
      .rejects.toThrow(/Insufficient quota/i);
  });
});
