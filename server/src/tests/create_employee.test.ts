
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type CreateEmployeeInput } from '../schema';
import { createEmployee } from '../handlers/create_employee';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateEmployeeInput = {
  id: 'EMP001',
  name: 'John Doe',
  department: 'Engineering',
  grade: 'G10',
  location: 'New York'
};

describe('createEmployee', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an employee', async () => {
    const result = await createEmployee(testInput);

    // Basic field validation
    expect(result.id).toEqual('EMP001');
    expect(result.name).toEqual('John Doe');
    expect(result.department).toEqual('Engineering');
    expect(result.grade).toEqual('G10');
    expect(result.location).toEqual('New York');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save employee to database', async () => {
    const result = await createEmployee(testInput);

    // Query using proper drizzle syntax
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, result.id))
      .execute();

    expect(employees).toHaveLength(1);
    expect(employees[0].id).toEqual('EMP001');
    expect(employees[0].name).toEqual('John Doe');
    expect(employees[0].department).toEqual('Engineering');
    expect(employees[0].grade).toEqual('G10');
    expect(employees[0].location).toEqual('New York');
    expect(employees[0].created_at).toBeInstanceOf(Date);
    expect(employees[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create employees with different grades', async () => {
    const g7Employee: CreateEmployeeInput = {
      id: 'EMP002',
      name: 'Jane Smith',
      department: 'HR',
      grade: 'G7',
      location: 'Boston'
    };

    const g13Employee: CreateEmployeeInput = {
      id: 'EMP003',
      name: 'Bob Johnson',
      department: 'Management',
      grade: 'G13',
      location: 'Chicago'
    };

    const result1 = await createEmployee(g7Employee);
    const result2 = await createEmployee(g13Employee);

    expect(result1.grade).toEqual('G7');
    expect(result2.grade).toEqual('G13');

    // Verify in database
    const employees = await db.select()
      .from(employeesTable)
      .execute();

    expect(employees).toHaveLength(2);
    expect(employees.find(e => e.id === 'EMP002')?.grade).toEqual('G7');
    expect(employees.find(e => e.id === 'EMP003')?.grade).toEqual('G13');
  });

  it('should throw error for duplicate employee ID', async () => {
    // Create first employee
    await createEmployee(testInput);

    // Attempt to create another employee with same ID
    await expect(createEmployee(testInput)).rejects.toThrow(/duplicate key value/i);
  });
});
