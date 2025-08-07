
import { db } from '../db';
import { gallonPickupsTable, employeesTable } from '../db/schema';
import { type GetPickupHistoryInput, type PickupHistory } from '../schema';
import { eq, and, gte, lte, desc, SQL } from 'drizzle-orm';

export async function getPickupHistory(input: GetPickupHistoryInput): Promise<PickupHistory[]> {
  try {
    // Build base query with join
    let baseQuery = db.select({
      id: gallonPickupsTable.id,
      employee_id: gallonPickupsTable.employee_id,
      employee_name: employeesTable.name,
      department: employeesTable.department,
      grade: employeesTable.grade,
      location: employeesTable.location,
      quantity: gallonPickupsTable.quantity,
      pickup_date: gallonPickupsTable.pickup_date,
      month: gallonPickupsTable.month,
      year: gallonPickupsTable.year
    })
    .from(gallonPickupsTable)
    .innerJoin(employeesTable, eq(gallonPickupsTable.employee_id, employeesTable.id));

    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    if (input.start_date) {
      conditions.push(gte(gallonPickupsTable.pickup_date, input.start_date));
    }

    if (input.end_date) {
      conditions.push(lte(gallonPickupsTable.pickup_date, input.end_date));
    }

    if (input.employee_id) {
      conditions.push(eq(gallonPickupsTable.employee_id, input.employee_id));
    }

    // Apply where clause and order by in a single chain
    const finalQuery = conditions.length > 0
      ? baseQuery.where(conditions.length === 1 ? conditions[0] : and(...conditions))
        .orderBy(desc(gallonPickupsTable.pickup_date))
      : baseQuery.orderBy(desc(gallonPickupsTable.pickup_date));

    const results = await finalQuery.execute();

    return results.map(result => ({
      id: result.id,
      employee_id: result.employee_id,
      employee_name: result.employee_name,
      department: result.department,
      grade: result.grade,
      location: result.location,
      quantity: result.quantity,
      pickup_date: result.pickup_date,
      month: result.month,
      year: result.year
    }));
  } catch (error) {
    console.error('Get pickup history failed:', error);
    throw error;
  }
}
