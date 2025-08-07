
import { db } from '../db';
import { adminUsersTable } from '../db/schema';
import { type AdminLoginInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function adminLogin(input: AdminLoginInput): Promise<{ success: boolean; token?: string }> {
  try {
    // Find admin user by username
    const users = await db.select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.username, input.username))
      .execute();

    if (users.length === 0) {
      return { success: false };
    }

    const user = users[0];

    // Simple password comparison (in production, use bcrypt.compare)
    if (user.password_hash !== input.password) {
      return { success: false };
    }

    // Generate a simple JWT-like token (in production, use proper JWT library)
    const token = `admin-${user.id}-${Date.now()}`;

    return { success: true, token };
  } catch (error) {
    console.error('Admin login failed:', error);
    throw error;
  }
}
