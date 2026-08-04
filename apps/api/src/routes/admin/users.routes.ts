/**
 * Admin Users Routes (read_only+ for read, support_rw+ for write)
 */
import * as adminUsers from "../../services/admin-users.service";
import { readOnlyAuth, supportRWAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// support_rw+ access

// =============================================================================
// Users Routes (read_only+ for read, support_rw+ for write)
// =============================================================================

const usersSearch = os.admin.users.search.use(readOnlyAuth).handler(async ({ input }) => {
  return adminUsers.searchUsers(input);
});

const usersGet = os.admin.users.get.use(readOnlyAuth).handler(async ({ input }) => {
  return adminUsers.getUserDetail(input.userId);
});

const usersGetActivityTimeline = os.admin.users.getActivityTimeline
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminUsers.getUserActivityTimeline(input);
  });

const usersGetSubscriptions = os.admin.users.getSubscriptions
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminUsers.getUserSubscriptions(input.userId);
  });

const usersAddNote = os.admin.users.addNote
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminUsers.addUserNote(input.userId, input.note, context.adminUser.id);
  });

const usersDeleteNote = os.admin.users.deleteNote
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminUsers.deleteUserNote(input.userId, input.noteId, context.adminUser.id);
  });

const usersResendVerificationEmail = os.admin.users.resendVerificationEmail
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminUsers.resendVerificationEmail(input.userId, input.reason, context.adminUser.id);
  });

export const usersRoutes = {
  search: usersSearch,
  get: usersGet,
  getActivityTimeline: usersGetActivityTimeline,
  getSubscriptions: usersGetSubscriptions,
  addNote: usersAddNote,
  deleteNote: usersDeleteNote,
  resendVerificationEmail: usersResendVerificationEmail,
};
