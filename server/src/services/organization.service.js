import { v4 as uuidv4 } from "uuid";
import { query, queryOne, queryAll } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Create organization
export const createOrganization = async (userId, { name, slug }) => {
  // Check if slug is unique
  const existing = await queryOne(
    "SELECT id FROM organizations WHERE slug = $1",
    [slug.toLowerCase()],
  );

  if (existing) {
    throw new AppError("Organization slug already taken", 400);
  }

  const orgId = uuidv4();

  // Create organization
  const org = await queryOne(
    `INSERT INTO organizations (id, name, slug, settings)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [orgId, name, slug.toLowerCase(), JSON.stringify({})],
  );

  if (!org) {
    throw new AppError("Failed to create organization", 500);
  }

  // Add creator as admin
  await query(
    `INSERT INTO user_organizations (id, user_id, organization_id, role)
     VALUES ($1, $2, $3, $4)`,
    [uuidv4(), userId, orgId, "admin"],
  );

  return org;
};

// Get user's organizations
export const getUserOrganizations = async (userId) => {
  const data = await queryAll(
    `SELECT uo.role, uo.joined_at, o.id, o.name, o.slug, o.settings, o.created_at
     FROM user_organizations uo
     JOIN organizations o ON o.id = uo.organization_id
     WHERE uo.user_id = $1`,
    [userId],
  );

  return data;
};

// Get organization by ID
export const getOrganizationById = async (orgId) => {
  const data = await queryOne("SELECT * FROM organizations WHERE id = $1", [
    orgId,
  ]);

  if (!data) {
    throw new AppError("Organization not found", 404);
  }

  return data;
};

// Update organization
export const updateOrganization = async (orgId, updates) => {
  const allowedUpdates = ["name", "settings"];
  const updateFields = [];
  const values = [orgId];
  let paramIndex = 2;

  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      updateFields.push(`${key} = $${paramIndex}`);
      values.push(
        key === "settings" ? JSON.stringify(updates[key]) : updates[key],
      );
      paramIndex++;
    }
  }

  if (updateFields.length === 0) {
    throw new AppError("No valid fields to update", 400);
  }

  const data = await queryOne(
    `UPDATE organizations SET ${updateFields.join(", ")}, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    values,
  );

  if (!data) {
    throw new AppError("Failed to update organization", 500);
  }

  return data;
};

// Delete organization
export const deleteOrganization = async (orgId) => {
  await query("DELETE FROM organizations WHERE id = $1", [orgId]);
  return { success: true };
};

// Get organization members
export const getOrganizationMembers = async (orgId) => {
  const data = await queryAll(
    `SELECT uo.role, uo.joined_at, u.id, u.email, u.first_name, u.last_name
     FROM user_organizations uo
     JOIN users u ON u.id = uo.user_id
     WHERE uo.organization_id = $1`,
    [orgId],
  );

  return data;
};

// Invite user to organization
export const inviteUserToOrganization = async (orgId, { email, role }) => {
  // Find user by email
  const user = await queryOne("SELECT id FROM users WHERE email = $1", [
    email.toLowerCase(),
  ]);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Check if already a member
  const existing = await queryOne(
    "SELECT id FROM user_organizations WHERE user_id = $1 AND organization_id = $2",
    [user.id, orgId],
  );

  if (existing) {
    throw new AppError("User is already a member", 400);
  }

  // Add user to organization
  await query(
    `INSERT INTO user_organizations (id, user_id, organization_id, role)
     VALUES ($1, $2, $3, $4)`,
    [uuidv4(), user.id, orgId, role || "user"],
  );

  return { success: true, userId: user.id };
};

// Update member role
export const updateMemberRole = async (orgId, userId, { role }) => {
  const validRoles = ["admin", "manager", "user", "observer"];
  if (!validRoles.includes(role)) {
    throw new AppError("Invalid role", 400);
  }

  await query(
    "UPDATE user_organizations SET role = $1 WHERE organization_id = $2 AND user_id = $3",
    [role, orgId, userId],
  );

  return { success: true };
};

// Remove member from organization
export const removeMemberFromOrganization = async (orgId, userId) => {
  await query(
    "DELETE FROM user_organizations WHERE organization_id = $1 AND user_id = $2",
    [orgId, userId],
  );

  return { success: true };
};
