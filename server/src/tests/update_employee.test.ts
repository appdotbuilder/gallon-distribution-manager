
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type UpdateEmployeeInput, type CreateEmployeeInput } from '../schema';
import { updateEmployee } from '../handlers/update_employee';
import { eq } from 'drizzle-orm';

describe('updateEmployee', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const testEmployee: CreateEmployeeInput = {
    id: 'EMP001',
    name: 'John Doe',
    department: 'Engineering',
    grade: 'G10',
    location: 'Office A'
  };

  // Helper function to create initial employee for testing
  const createInitialEmployee = async (employee: CreateEmployeeInput) => {
    const result = await db.insert(employeesTable)
      .values({
        id: employee.id,
        name: employee.name,
        department: employee.department,
        grade: employee.grade,
        location: employee.location
      })
      .returning()
      .execute();
    
    return result[0];
  };

  it('should update employee name', async () => {
    // Create initial employee
    await createInitialEmployee(testEmployee);

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      name: 'Jane Doe'
    };

    const result = await updateEmployee(updateInput);

    expect(result.id).toEqual('EMP001');
    expect(result.name).toEqual('Jane Doe');
    expect(result.department).toEqual('Engineering'); // Unchanged
    expect(result.grade).toEqual('G10'); // Unchanged
    expect(result.location).toEqual('Office A'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields', async () => {
    // Create initial employee
    await createInitialEmployee(testEmployee);

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      name: 'Jane Smith',
      department: 'Marketing',
      grade: 'G12'
    };

    const result = await updateEmployee(updateInput);

    expect(result.id).toEqual('EMP001');
    expect(result.name).toEqual('Jane Smith');
    expect(result.department).toEqual('Marketing');
    expect(result.grade).toEqual('G12');
    expect(result.location).toEqual('Office A'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update all fields', async () => {
    // Create initial employee
    await createInitialEmployee(testEmployee);

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      name: 'Bob Wilson',
      department: 'Sales',
      grade: 'G8',
      location: 'Office B'
    };

    const result = await updateEmployee(updateInput);

    expect(result.id).toEqual('EMP001');
    expect(result.name).toEqual('Bob Wilson');
    expect(result.department).toEqual('Sales');
    expect(result.grade).toEqual('G8');
    expect(result.location).toEqual('Office B');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save updated employee to database', async () => {
    // Create initial employee
    await createInitialEmployee(testEmployee);

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      name: 'Updated Name',
      department: 'Updated Department'
    };

    await updateEmployee(updateInput);

    // Verify changes were persisted
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, 'EMP001'))
      .execute();

    expect(employees).toHaveLength(1);
    expect(employees[0].name).toEqual('Updated Name');
    expect(employees[0].department).toEqual('Updated Department');
    expect(employees[0].grade).toEqual('G10'); // Unchanged
    expect(employees[0].location).toEqual('Office A'); // Unchanged
    expect(employees[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update updated_at timestamp', async () => {
    // Create initial employee
    const created = await createInitialEmployee(testEmployee);
    const originalUpdatedAt = created.updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      name: 'New Name'
    };

    const result = await updateEmployee(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should throw error for non-existent employee', async () => {
    const updateInput: UpdateEmployeeInput = {
      id: 'NONEXISTENT',
      name: 'Test Name'
    };

    await expect(updateEmployee(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should handle partial updates with only one field', async () => {
    // Create initial employee
    await createInitialEmployee(testEmployee);

    const updateInput: UpdateEmployeeInput = {
      id: 'EMP001',
      grade: 'G13'
    };

    const result = await updateEmployee(updateInput);

    expect(result.grade).toEqual('G13');
    expect(result.name).toEqual('John Doe'); // Unchanged
    expect(result.department).toEqual('Engineering'); // Unchanged
    expect(result.location).toEqual('Office A'); // Unchanged
  });
});
