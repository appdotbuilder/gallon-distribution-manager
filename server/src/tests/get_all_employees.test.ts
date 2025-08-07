
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type CreateEmployeeInput } from '../schema';
import { getAllEmployees } from '../handlers/get_all_employees';

// Test employee data
const testEmployee1: CreateEmployeeInput = {
  id: 'EMP001',
  name: 'John Doe',
  department: 'Engineering',
  grade: 'G10',
  location: 'Building A'
};

const testEmployee2: CreateEmployeeInput = {
  id: 'EMP002',
  name: 'Jane Smith',
  department: 'Marketing',
  grade: 'G8',
  location: 'Building B'
};

const testEmployee3: CreateEmployeeInput = {
  id: 'EMP003',
  name: 'Bob Wilson',
  department: 'HR',
  grade: 'G12',
  location: 'Building C'
};

describe('getAllEmployees', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no employees exist', async () => {
    const result = await getAllEmployees();

    expect(result).toEqual([]);
  });

  it('should return all employees when they exist', async () => {
    // Create test employees
    await db.insert(employeesTable)
      .values([testEmployee1, testEmployee2, testEmployee3])
      .execute();

    const result = await getAllEmployees();

    expect(result).toHaveLength(3);
    
    // Check that all employees are returned
    const employeeIds = result.map(emp => emp.id);
    expect(employeeIds).toContain('EMP001');
    expect(employeeIds).toContain('EMP002');
    expect(employeeIds).toContain('EMP003');
  });

  it('should return employees with all correct fields', async () => {
    // Create single test employee
    await db.insert(employeesTable)
      .values(testEmployee1)
      .execute();

    const result = await getAllEmployees();

    expect(result).toHaveLength(1);
    const employee = result[0];

    // Verify all fields are present and correct
    expect(employee.id).toEqual('EMP001');
    expect(employee.name).toEqual('John Doe');
    expect(employee.department).toEqual('Engineering');
    expect(employee.grade).toEqual('G10');
    expect(employee.location).toEqual('Building A');
    expect(employee.created_at).toBeInstanceOf(Date);
    expect(employee.updated_at).toBeInstanceOf(Date);
  });

  it('should return employees from multiple departments and grades', async () => {
    // Create employees with different departments and grades
    await db.insert(employeesTable)
      .values([testEmployee1, testEmployee2, testEmployee3])
      .execute();

    const result = await getAllEmployees();

    expect(result).toHaveLength(3);

    // Check department diversity
    const departments = result.map(emp => emp.department);
    expect(departments).toContain('Engineering');
    expect(departments).toContain('Marketing');
    expect(departments).toContain('HR');

    // Check grade diversity
    const grades = result.map(emp => emp.grade);
    expect(grades).toContain('G10');
    expect(grades).toContain('G8');
    expect(grades).toContain('G12');

    // Check location diversity
    const locations = result.map(emp => emp.location);
    expect(locations).toContain('Building A');
    expect(locations).toContain('Building B');
    expect(locations).toContain('Building C');
  });

  it('should return employees with valid timestamps', async () => {
    await db.insert(employeesTable)
      .values(testEmployee1)
      .execute();

    const result = await getAllEmployees();

    expect(result).toHaveLength(1);
    const employee = result[0];

    // Verify timestamps are valid Date objects
    expect(employee.created_at).toBeInstanceOf(Date);
    expect(employee.updated_at).toBeInstanceOf(Date);
    
    // Verify timestamps are reasonable (created within last minute)
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    
    expect(employee.created_at >= oneMinuteAgo).toBe(true);
    expect(employee.updated_at >= oneMinuteAgo).toBe(true);
  });
});
