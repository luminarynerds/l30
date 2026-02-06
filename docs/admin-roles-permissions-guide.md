# Admin Roles & Permissions Management Guide

## Overview

The Roles & Permissions management system allows administrators to efficiently manage system access control and user capabilities. This guide covers all features and workflows available in the `/admin/users` dashboard.

## Table of Contents

1. [Accessing the Interface](#accessing-the-interface)
2. [Understanding Roles](#understanding-roles)
3. [Managing Permissions](#managing-permissions)
4. [Permission Templates](#permission-templates)
5. [Role Operations](#role-operations)
6. [Best Practices](#best-practices)
7. [Common Tasks](#common-tasks)
8. [Troubleshooting](#troubleshooting)

---

## Accessing the Interface

### Prerequisites
- Admin or Super Admin role required
- Active authentication session

### Steps to Access

1. Navigate to **User Management** (`/admin/users`)
2. Click the **"Roles & Permissions"** tab (next to Users tab)
3. The interface will load with:
   - Role sidebar on the left
   - Permissions panel on the right

> **Note:** Initial load may take a few seconds while fetching role and permission data.

---

## Understanding Roles

### What is a Role?

A role is a collection of permissions that defines what a user can do in the system. Each user is assigned exactly one role.

### System Roles

The system includes the following built-in roles:

| Role | Purpose | Use Case |
|------|---------|----------|
| **SUPER_ADMIN** | Full system access | System administrators |
| **ADMIN** | Administrative functions | Library managers |
| **STAFF** | Standard staff access | Library staff members |
| **PATRON** | Library patron access | Regular patrons |
| **CHILD** | Child patron access | Child patrons (COPPA) |
| **DIRECTOR** | Director-level access | Library directors |
| **LEGAL** | Legal compliance | Law enforcement requests |

### Role Details

When you select a role, you'll see:

- **Role Name**: The role's display name
- **Description**: What the role is for
- **Permission Count**: Number of permissions assigned
- **Permission Grid**: All available permissions with toggle status

---

## Managing Permissions

### Understanding Permissions

Permissions are individual capabilities that control what users with a role can do. Each permission has:

- **Name**: Human-readable description
- **Code**: Technical identifier (e.g., `circulation.checkout`)
- **Description**: Detailed explanation of what the permission allows
- **Category**: Grouping for organization (e.g., circulation, catalog, patron)

### Permission Categories

Permissions are organized by category:

- **Circulation**: Checkout, renewal, return, hold operations
- **Catalog**: View, create, update, delete catalog items
- **Patron**: View, create, update patron information
- **Reports**: Generate and view reports
- **Analytics**: Access analytics features
- **Settings**: Administrative settings access

### Toggling Permissions

To add or remove a single permission:

1. Select a role from the sidebar
2. Locate the permission in the grid
3. Click the **checkbox** next to the permission
4. The system updates immediately
5. A success notification appears

#### Permission States

- **Unchecked (Gray)**: Permission not assigned
- **Checked (Green)**: Permission assigned
- **Spinning loader**: Update in progress

---

## Permission Templates

### What Are Templates?

Permission templates are pre-configured sets of permissions for common role types. They allow you to quickly set up roles without manually selecting each permission.

### Available Templates

#### 1. **Full Circulation Access**
Enables all checkout, renewal, hold, and return operations
- **Use for**: Circulation staff, checkout operators
- **Includes**: All circulation.* permissions

#### 2. **Catalog Management**
Enables complete catalog operations
- **Use for**: Catalogers, metadata specialists
- **Includes**: All catalog.* permissions

#### 3. **Patron Management**
Enables patron account operations
- **Use for**: Account specialists, registration staff
- **Includes**: All patron.* permissions

#### 4. **Reports (Read Only)**
Enables viewing reports without modification
- **Use for**: Supervisors, analysts
- **Includes**: All reports.view permissions

#### 5. **Basic Staff Access**
Essential permissions for basic staff operations
- **Use for**: New staff, limited access accounts
- **Includes**: Basic circulation and catalog view permissions

### Applying a Template

1. Select a role from the sidebar
2. Scroll to **"Quick Templates"** section
3. Click on a template card
4. A modal appears with template options
5. Click the desired template to apply
6. Existing permissions are replaced with template permissions
7. A success notification confirms the application

> **⚠️ Warning**: Applying a template replaces all current permissions. You cannot undo this action, but you can manually adjust permissions afterward.

---

## Role Operations

### Creating a New Role

1. Click the **"+"** button in the Roles sidebar header
2. A modal opens with form fields:
   - **Role Name** (required): Unique identifier for the role
   - **Description** (optional): Purpose and use case
3. Fill in the fields
4. Click **"Create Role"**
5. The new role appears in the sidebar
6. Assign permissions as needed

### Editing a Role

#### Editing Basic Information

1. Hover over a role in the sidebar
2. Click the **pencil (edit) icon** that appears
3. Update the name and/or description
4. Click **"Save Changes"**

#### Editing Permissions

1. Select the role from the sidebar
2. Manually toggle individual permissions in the grid, OR
3. Apply a template (see Permission Templates section)

### Deleting a Role

1. Hover over a role in the sidebar
2. Click the **pencil (edit) icon**
3. In the edit modal, click **"Delete Role"** (red button)
4. Confirm the deletion in the confirmation dialog
5. The role is permanently deleted

> **⚠️ Warning**: Ensure no users are assigned to this role before deleting.

---

## Best Practices

### Permission Management

1. **Principle of Least Privilege**
   - Grant only necessary permissions
   - Start with minimal permissions and add as needed
   - Regularly audit role permissions

2. **Consistent Role Design**
   - Similar roles should have similar permissions
   - Use templates as starting points
   - Document custom role purposes

3. **Use Templates**
   - Apply templates for common roles
   - Customize with individual permission toggles
   - Reduces configuration time and errors

4. **Permission Naming**
   - Follow the code pattern: `category.action`
   - Keep descriptions clear and specific
   - Avoid vague permission names

### Role Management

1. **Meaningful Names**
   - Use descriptive role names (e.g., "Circulation Manager" not "Role2")
   - Include seniority level if applicable
   - Keep names short but specific

2. **Documentation**
   - Fill in the description field with the role's purpose
   - Note any special requirements or restrictions
   - Update descriptions when roles change

3. **Regular Audits**
   - Periodically review role assignments
   - Check for orphaned or duplicate roles
   - Remove unused roles

4. **Testing**
   - Test permissions before assigning to users
   - Verify users can access required features
   - Check that restricted features are blocked

---

## Common Tasks

### Task: Create a Circulation Manager Role

1. Click **"+"** in Roles sidebar
2. Enter name: `Circulation Manager`
3. Enter description: `Manages circulation operations and staff`
4. Click **"Create Role"**
5. In sidebar, hover and click edit icon on new role
6. Look for **"Quick Templates"**
7. Click **"Full Circulation Access"** template
8. In modal, select the template to apply
9. Review permissions and customize as needed

**Expected Result**: New role with circulation permissions appears in sidebar

---

### Task: Update an Existing Role's Permissions

1. Click the role in the sidebar
2. Scroll to **"Permissions"** section
3. Find the permission to add/remove
4. Click the **checkbox** next to it
5. Wait for success notification
6. Repeat for additional permissions

**Expected Result**: Permissions update in real-time with visual feedback

---

### Task: Apply a Template to Multiple Roles

1. For each role that needs the template:
   - Click the role in sidebar
   - Click a template in "Quick Templates"
   - Select the template in the modal
   - Confirm application
2. Repeat for all target roles

> **Note**: Currently, templates must be applied one role at a time

---

## Troubleshooting

### Issue: Roles Not Loading

**Symptoms**: Sidebar appears empty or shows loading spinner indefinitely

**Solutions**:
1. Refresh the page (F5)
2. Clear browser cache
3. Check network connectivity
4. Try again in a few moments
5. If persistent, contact system administrator

**How to Report**:
- Note the time the issue occurred
- Share any error messages shown
- Provide your browser information
- Contact: [system administrator email]

---

### Issue: Permission Changes Not Saving

**Symptoms**: Checkbox states revert or don't change

**Solutions**:
1. Ensure authentication is still active
2. Refresh the page
3. Try toggling the permission again
4. Wait for the loading spinner to complete
5. Check your internet connection

---

### Issue: Template Application Failed

**Symptoms**: Template modal shows error or nothing happens

**Solutions**:
1. Close and reopen the template modal
2. Select the template again
3. If error persists, try applying a different template
4. Refresh the page and try again

---

### Issue: Cannot Create/Edit Roles

**Symptoms**: Modal shows but submit button is disabled or form won't submit

**Potential Causes**:
1. **Form validation**: Ensure all required fields are filled
   - Role name is required
   - Name must be 1-100 characters
   - Description must be 0-500 characters

2. **Permission issues**: May not have role creation permissions
   - Only Super Admin or Admin can create roles
   - Check your current role

3. **Network issues**: Check internet connectivity

**Resolution**:
- Verify all form fields are valid
- Check your role permissions
- Ensure network connectivity
- Try again in a different browser if issue persists

---

## API Integration

For developers integrating with the roles and permissions API:

### Endpoints

- `GET /api/v1/roles` - List all roles
- `GET /api/v1/roles/{role_id}` - Get specific role
- `POST /api/v1/roles` - Create new role
- `PUT /api/v1/roles/{role_id}` - Update role
- `DELETE /api/v1/roles/{role_id}` - Delete role
- `GET /api/v1/permissions` - List all permissions
- `POST /api/v1/roles/{role_id}/permissions/{permission_id}` - Assign permission
- `DELETE /api/v1/roles/{role_id}/permissions/{permission_id}` - Remove permission

### Authentication

All endpoints require:
```
Authorization: Bearer <auth_token>
```

---

## Security Considerations

1. **Access Control**: Only admins can manage roles and permissions
2. **Audit Logging**: All role/permission changes are logged
3. **Principle of Least Privilege**: Assign minimal required permissions
4. **Regular Audits**: Review role assignments periodically
5. **Test Changes**: Always test permission changes before deploying to production

---

## FAQ

**Q: Can I temporarily disable a role instead of deleting it?**
A: Currently, roles cannot be disabled. Instead, create an inactive version of the role with a note in the description, or contact your system administrator for alternatives.

**Q: How many permissions can a role have?**
A: Unlimited. A role can have any number of permissions from 0 to all available permissions.

**Q: What happens if I delete a role that users are assigned to?**
A: Users will lose access to system features. Always reassign users before deleting a role.

**Q: Can users have multiple roles?**
A: Currently, each user is assigned exactly one role. Discuss multi-role support needs with your administrator.

**Q: Are there role templates for specific libraries?**
A: Templates are system-wide. Custom templates may be added by system administrators upon request.

---

## Support & Contact

For additional help:

- **Documentation**: [System Wiki/Knowledge Base]
- **Support Email**: [support@example.com]
- **Slack Channel**: #admin-support
- **Issue Tracker**: [GitHub Issues]

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | Feb 2026 | Initial release with role creation, editing, and permission templates |

---

**Last Updated**: February 2026
**Status**: Approved for Production Use
