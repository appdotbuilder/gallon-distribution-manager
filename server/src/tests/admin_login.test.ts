
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { adminUsersTable } from '../db/schema';
import { type AdminLoginInput } from '../schema';
import { adminLogin } from '../handlers/admin_login';
import { eq } from 'drizzle-orm';

// Test input
const testInput: AdminLoginInput = {
  username: 'admin',
  password: 'password123'
};

describe('adminLogin', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should authenticate admin user with correct credentials', async () => {
    // Create test admin user
    await db.insert(adminUsersTable)
      .values({
        username: 'admin',
        password_hash: 'password123'
      })
      .execute();

    const result = await adminLogin(testInput);

    expect(result.success).toBe(true);
    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');
    expect(result.token?.startsWith('admin-')).toBe(true);
  });

  it('should reject login with incorrect password', async () => {
    // Create test admin user
    await db.insert(adminUsersTable)
      .values({
        username: 'admin',
        password_hash: 'password123'
      })
      .execute();

    const wrongPasswordInput: AdminLoginInput = {
      username: 'admin',
      password: 'wrongpassword'
    };

    const result = await adminLogin(wrongPasswordInput);

    expect(result.success).toBe(false);
    expect(result.token).toBeUndefined();
  });

  it('should reject login with non-existent username', async () => {
    const nonExistentInput: AdminLoginInput = {
      username: 'nonexistent',
      password: 'password123'
    };

    const result = await adminLogin(nonExistentInput);

    expect(result.success).toBe(false);
    expect(result.token).toBeUndefined();
  });

  it('should find correct admin user in database', async () => {
    // Create multiple admin users
    await db.insert(adminUsersTable)
      .values([
        { username: 'admin1', password_hash: 'password1' },
        { username: 'admin2', password_hash: 'password2' }
      ])
      .execute();

    const loginInput: AdminLoginInput = {
      username: 'admin2',
      password: 'password2'
    };

    const result = await adminLogin(loginInput);

    expect(result.success).toBe(true);
    expect(result.token).toBeDefined();

    // Verify the correct user was authenticated by checking database
    const users = await db.select()
      .from(adminUsersTable)
      .where(eq(adminUsersTable.username, 'admin2'))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].username).toEqual('admin2');
  });
});
