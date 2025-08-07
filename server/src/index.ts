
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  createEmployeeInputSchema,
  updateEmployeeInputSchema,
  getEmployeeByIdInputSchema,
  createGallonPickupInputSchema,
  adminLoginInputSchema,
  getPickupHistoryInputSchema
} from './schema';

// Import handlers
import { createEmployee } from './handlers/create_employee';
import { updateEmployee } from './handlers/update_employee';
import { deleteEmployee } from './handlers/delete_employee';
import { getAllEmployees } from './handlers/get_all_employees';
import { getEmployeeWithQuota } from './handlers/get_employee_with_quota';
import { createGallonPickup } from './handlers/create_gallon_pickup';
import { getPickupHistory } from './handlers/get_pickup_history';
import { adminLogin } from './handlers/admin_login';
import { getQuotaSummary } from './handlers/get_quota_summary';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Employee management routes
  createEmployee: publicProcedure
    .input(createEmployeeInputSchema)
    .mutation(({ input }) => createEmployee(input)),

  updateEmployee: publicProcedure
    .input(updateEmployeeInputSchema)
    .mutation(({ input }) => updateEmployee(input)),

  deleteEmployee: publicProcedure
    .input(getEmployeeByIdInputSchema)
    .mutation(({ input }) => deleteEmployee(input)),

  getAllEmployees: publicProcedure
    .query(() => getAllEmployees()),

  getEmployeeWithQuota: publicProcedure
    .input(getEmployeeByIdInputSchema)
    .query(({ input }) => getEmployeeWithQuota(input)),

  // Gallon pickup routes
  createGallonPickup: publicProcedure
    .input(createGallonPickupInputSchema)
    .mutation(({ input }) => createGallonPickup(input)),

  getPickupHistory: publicProcedure
    .input(getPickupHistoryInputSchema)
    .query(({ input }) => getPickupHistory(input)),

  // Admin routes
  adminLogin: publicProcedure
    .input(adminLoginInputSchema)
    .mutation(({ input }) => adminLogin(input)),

  getQuotaSummary: publicProcedure
    .query(() => getQuotaSummary()),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
