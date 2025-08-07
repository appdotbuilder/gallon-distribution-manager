
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type CreateEmployeeInput, type GetEmployeeByIdInput } from '../schema';
import { getEmployeeWithQuota } from '../handlers/get_employee_with_quota';

describe('getEmployeeWithQuota', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const testEmployee: CreateEmployeeInput = {
    id: 'EMP001',
    name: 'John Doe',
    department: 'Engineering',
    grade: 'G7',
    location: 'Office A'
  };

  const testInput: GetEmployeeByIdInput = {
    employee_id: 'EMP001'
  };

  it('should return employee with quota information', async () => {
    // Create test employee
    await db.insert(employeesTable)
      .values({
        ...testEmployee
      })
      .execute();

    const result = await getEmployeeWithQuota(testInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual('EMP001');
    expect(result!.name).toEqual('John Doe');
    expect(result!.department).toEqual('Engineering');
    expect(result!.grade).toEqual('G7');
    expect(result!.location).toEqual('Office A');
    expect(result!.monthly_quota).toEqual(24); // G7 quota is 24
    expect(result!.current_month_used).toEqual(0);
    expect(result!.remaining_quota).toEqual(24);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent employee', async () => {
    const result = await getEmployeeWithQuota({
      employee_id: 'NONEXISTENT'
    });

    expect(result).toBeNull();
  });

  it('should calculate correct quota for different grades', async () => {
    // Test G9 employee (12 gallon quota)
    const g9Employee = {
      ...testEmployee,
      id: 'EMP002',
      grade: 'G9' as const
    };

    await db.insert(employeesTable)
      .values(g9Employee)
      .execute();

    const result = await getEmployeeWithQuota({
      employee_id: 'EMP002'
    });

    expect(result).not.toBeNull();
    expect(result!.grade).toEqual('G9');
    expect(result!.monthly_quota).toEqual(12);
    expect(result!.remaining_quota).toEqual(12);
  });

  it('should calculate current month usage correctly', async () => {
    // Create test employee
    await db.insert(employeesTable)
      .values(testEmployee)
      .execute();

    // Add some pickups for current month
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    await db.insert(gallonPickupsTable)
      .values([
        {
          employee_id: 'EMP001',
          quantity: 5,
          month: currentMonth,
          year: currentYear
        },
        {
          employee_id: 'EMP001',
          quantity: 3,
          month: currentMonth,
          year: currentYear
        }
      ])
      .execute();

    const result = await getEmployeeWithQuota(testInput);

    expect(result).not.toBeNull();
    expect(result!.current_month_used).toEqual(8); // 5 + 3
    expect(result!.remaining_quota).toEqual(16); // 24 - 8
  });

  it('should not count pickups from different months', async () => {
    // Create test employee
    await db.insert(employeesTable)
      .values(testEmployee)
      .execute();

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // Add pickups for current month and previous month
    await db.insert(gallonPickupsTable)
      .values([
        {
          employee_id: 'EMP001',
          quantity: 5,
          month: currentMonth,
          year: currentYear
        },
        {
          employee_id: 'EMP001',
          quantity: 10, // This should not be counted
          month: previousMonth,
          year: previousYear
        }
      ])
      .execute();

    const result = await getEmployeeWithQuota(testInput);

    expect(result).not.toBeNull();
    expect(result!.current_month_used).toEqual(5); // Only current month
    expect(result!.remaining_quota).toEqual(19); // 24 - 5
  });

  it('should handle remaining quota not going below zero', async () => {
    // Create test employee
    await db.insert(employeesTable)
      .values(testEmployee)
      .execute();

    // Add pickups exceeding quota
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    await db.insert(gallonPickupsTable)
      .values({
        employee_id: 'EMP001',
        quantity: 30, // Exceeds G7 quota of 24
        month: currentMonth,
        year: currentYear
      })
      .execute();

    const result = await getEmployeeWithQuota(testInput);

    expect(result).not.toBeNull();
    expect(result!.current_month_used).toEqual(30);
    expect(result!.remaining_quota).toEqual(0); // Should not be negative
  });

  it('should handle high grade employees with lower quotas', async () => {
    // Test G13 employee (7 gallon quota)
    const g13Employee = {
      ...testEmployee,
      id: 'EMP003',
      grade: 'G13' as const
    };

    await db.insert(employeesTable)
      .values(g13Employee)
      .execute();

    const result = await getEmployeeWithQuota({
      employee_id: 'EMP003'
    });

    expect(result).not.toBeNull();
    expect(result!.grade).toEqual('G13');
    expect(result!.monthly_quota).toEqual(7);
    expect(result!.remaining_quota).toEqual(7);
  });
});
