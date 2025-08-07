
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type Employee } from '../schema';

export const getAllEmployees = async (): Promise<Employee[]> => {
  try {
    const results = await db.select()
      .from(employeesTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get all employees:', error);
    throw error;
  }
};
