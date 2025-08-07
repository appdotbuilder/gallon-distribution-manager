
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type GetEmployeeByIdInput } from '../schema';
import { deleteEmployee } from '../handlers/delete_employee';
import { eq } from 'drizzle-orm';

// Test input
const testInput: GetEmployeeByIdInput = {
  employee_id: 'EMP001'
};

describe('deleteEmployee', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an employee successfully', async () => {
    // Create test employee first
    await db.insert(employeesTable)
      .values({
        id: 'EMP001',
        name: 'John Doe',
        department: 'Engineering',
        grade: 'G9',
        location: 'Building A'
      })
      .execute();

    const result = await deleteEmployee(testInput);

    expect(result.success).toBe(true);

    // Verify employee was deleted from database
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, 'EMP001'))
      .execute();

    expect(employees).toHaveLength(0);
  });

  it('should return false when employee does not exist', async () => {
    const result = await deleteEmployee({ employee_id: 'NONEXISTENT' });

    expect(result.success).toBe(false);
  });

  it('should delete related gallon pickup records', async () => {
    // Create test employee
    await db.insert(employeesTable)
      .values({
        id: 'EMP001',
        name: 'John Doe',
        department: 'Engineering',
        grade: 'G9',
        location: 'Building A'
      })
      .execute();

    // Create related gallon pickup records
    await db.insert(gallonPickupsTable)
      .values([
        {
          employee_id: 'EMP001',
          quantity: 2,
          month: 1,
          year: 2024
        },
        {
          employee_id: 'EMP001',
          quantity: 3,
          month: 2,
          year: 2024
        }
      ])
      .execute();

    const result = await deleteEmployee(testInput);

    expect(result.success).toBe(true);

    // Verify pickup records were deleted
    const pickups = await db.select()
      .from(gallonPickupsTable)
      .where(eq(gallonPickupsTable.employee_id, 'EMP001'))
      .execute();

    expect(pickups).toHaveLength(0);

    // Verify employee was deleted
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, 'EMP001'))
      .execute();

    expect(employees).toHaveLength(0);
  });

  it('should handle deletion of employee with no pickup records', async () => {
    // Create test employee without any pickup records
    await db.insert(employeesTable)
      .values({
        id: 'EMP002',
        name: 'Jane Smith',
        department: 'HR',
        grade: 'G8',
        location: 'Building B'
      })
      .execute();

    const result = await deleteEmployee({ employee_id: 'EMP002' });

    expect(result.success).toBe(true);

    // Verify employee was deleted
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, 'EMP002'))
      .execute();

    expect(employees).toHaveLength(0);
  });
});
