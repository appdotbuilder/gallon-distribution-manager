
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type GetPickupHistoryInput, type CreateEmployeeInput } from '../schema';
import { getPickupHistory } from '../handlers/get_pickup_history';

// Test employee data
const testEmployee1: CreateEmployeeInput = {
  id: 'EMP001',
  name: 'John Doe',
  department: 'IT',
  grade: 'G9',
  location: 'Building A'
};

const testEmployee2: CreateEmployeeInput = {
  id: 'EMP002',
  name: 'Jane Smith',
  department: 'HR',
  grade: 'G10',
  location: 'Building B'
};

describe('getPickupHistory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no pickups exist', async () => {
    const input: GetPickupHistoryInput = {};
    const result = await getPickupHistory(input);

    expect(result).toEqual([]);
  });

  it('should return all pickup history records', async () => {
    // Create test employees
    await db.insert(employeesTable).values([
      {
        id: testEmployee1.id,
        name: testEmployee1.name,
        department: testEmployee1.department,
        grade: testEmployee1.grade,
        location: testEmployee1.location
      },
      {
        id: testEmployee2.id,
        name: testEmployee2.name,
        department: testEmployee2.department,
        grade: testEmployee2.grade,
        location: testEmployee2.location
      }
    ]).execute();

    // Create test pickup records
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      },
      {
        employee_id: testEmployee2.id,
        quantity: 3,
        pickup_date: yesterday,
        month: yesterday.getMonth() + 1,
        year: yesterday.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {};
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(2);

    // Check first record (should be ordered by pickup_date desc, so today's record first)
    const todayPickup = result.find(p => p.employee_id === testEmployee1.id);
    expect(todayPickup).toBeDefined();
    expect(todayPickup!.employee_name).toEqual('John Doe');
    expect(todayPickup!.department).toEqual('IT');
    expect(todayPickup!.grade).toEqual('G9');
    expect(todayPickup!.location).toEqual('Building A');
    expect(todayPickup!.quantity).toEqual(5);
    expect(todayPickup!.pickup_date).toBeInstanceOf(Date);

    // Check second record
    const yesterdayPickup = result.find(p => p.employee_id === testEmployee2.id);
    expect(yesterdayPickup).toBeDefined();
    expect(yesterdayPickup!.employee_name).toEqual('Jane Smith');
    expect(yesterdayPickup!.department).toEqual('HR');
    expect(yesterdayPickup!.grade).toEqual('G10');
    expect(yesterdayPickup!.location).toEqual('Building B');
    expect(yesterdayPickup!.quantity).toEqual(3);
    expect(yesterdayPickup!.pickup_date).toBeInstanceOf(Date);
  });

  it('should filter by employee_id', async () => {
    // Create test employee
    await db.insert(employeesTable).values([
      {
        id: testEmployee1.id,
        name: testEmployee1.name,
        department: testEmployee1.department,
        grade: testEmployee1.grade,
        location: testEmployee1.location
      },
      {
        id: testEmployee2.id,
        name: testEmployee2.name,
        department: testEmployee2.department,
        grade: testEmployee2.grade,
        location: testEmployee2.location
      }
    ]).execute();

    // Create pickup records for both employees
    const today = new Date();
    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      },
      {
        employee_id: testEmployee2.id,
        quantity: 3,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {
      employee_id: testEmployee1.id
    };
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(1);
    expect(result[0].employee_id).toEqual(testEmployee1.id);
    expect(result[0].employee_name).toEqual('John Doe');
    expect(result[0].quantity).toEqual(5);
  });

  it('should filter by date range', async () => {
    // Create test employee
    await db.insert(employeesTable).values({
      id: testEmployee1.id,
      name: testEmployee1.name,
      department: testEmployee1.department,
      grade: testEmployee1.grade,
      location: testEmployee1.location
    }).execute();

    // Create pickup records with different dates
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      },
      {
        employee_id: testEmployee1.id,
        quantity: 3,
        pickup_date: yesterday,
        month: yesterday.getMonth() + 1,
        year: yesterday.getFullYear()
      },
      {
        employee_id: testEmployee1.id,
        quantity: 2,
        pickup_date: twoDaysAgo,
        month: twoDaysAgo.getMonth() + 1,
        year: twoDaysAgo.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {
      start_date: yesterday,
      end_date: today
    };
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(2);
    result.forEach(pickup => {
      expect(pickup.pickup_date >= yesterday).toBe(true);
      expect(pickup.pickup_date <= today).toBe(true);
    });
  });

  it('should filter by start_date only', async () => {
    // Create test employee
    await db.insert(employeesTable).values({
      id: testEmployee1.id,
      name: testEmployee1.name,
      department: testEmployee1.department,
      grade: testEmployee1.grade,
      location: testEmployee1.location
    }).execute();

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      },
      {
        employee_id: testEmployee1.id,
        quantity: 3,
        pickup_date: yesterday,
        month: yesterday.getMonth() + 1,
        year: yesterday.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {
      start_date: today
    };
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(1);
    expect(result[0].pickup_date >= today).toBe(true);
    expect(result[0].quantity).toEqual(5);
  });

  it('should combine employee_id and date filters', async () => {
    // Create test employees
    await db.insert(employeesTable).values([
      {
        id: testEmployee1.id,
        name: testEmployee1.name,
        department: testEmployee1.department,
        grade: testEmployee1.grade,
        location: testEmployee1.location
      },
      {
        id: testEmployee2.id,
        name: testEmployee2.name,
        department: testEmployee2.department,
        grade: testEmployee2.grade,
        location: testEmployee2.location
      }
    ]).execute();

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      },
      {
        employee_id: testEmployee1.id,
        quantity: 3,
        pickup_date: yesterday,
        month: yesterday.getMonth() + 1,
        year: yesterday.getFullYear()
      },
      {
        employee_id: testEmployee2.id,
        quantity: 2,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {
      employee_id: testEmployee1.id,
      start_date: today
    };
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(1);
    expect(result[0].employee_id).toEqual(testEmployee1.id);
    expect(result[0].pickup_date >= today).toBe(true);
    expect(result[0].quantity).toEqual(5);
  });

  it('should order results by pickup_date descending', async () => {
    // Create test employee
    await db.insert(employeesTable).values({
      id: testEmployee1.id,
      name: testEmployee1.name,
      department: testEmployee1.department,
      grade: testEmployee1.grade,
      location: testEmployee1.location
    }).execute();

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    await db.insert(gallonPickupsTable).values([
      {
        employee_id: testEmployee1.id,
        quantity: 3,
        pickup_date: yesterday,
        month: yesterday.getMonth() + 1,
        year: yesterday.getFullYear()
      },
      {
        employee_id: testEmployee1.id,
        quantity: 5,
        pickup_date: today,
        month: today.getMonth() + 1,
        year: today.getFullYear()
      }
    ]).execute();

    const input: GetPickupHistoryInput = {};
    const result = await getPickupHistory(input);

    expect(result).toHaveLength(2);
    // First result should be the most recent (today)
    expect(result[0].pickup_date.getTime()).toBeGreaterThanOrEqual(result[1].pickup_date.getTime());
  });
});
