# Access control – business units, roles and permissions

Recorded 2026-12-23. This is the authoritative description of who can see and
do what across the NorthStars platform. It complements
[`email-architecture.md`](./email-architecture.md) (mailboxes) and
[`company-structure.md`](./company-structure.md) (group hierarchy).

## 1. Business units

Every admin account belongs to exactly one unit (`admin_users.business`):

| Unit | Key | Covers |
| --- | --- | --- |
| NorthStars by Alyafie Group | `group` | Parent company, shared/legal pages, automated reports |
| NorthStar Travel | `travel` | Travel site, bookings, travel stock |
| Al-Gharamah Medical Tourism | `medical` | Medical tourism page, programmes, patient enquiries |
| NorthStar eCommerce | `ecommerce` | Store, orders, eCommerce stock |
| NorthStar Ventures | `ventures` | Partnerships, consulting, ventures |

Rules:
- Super admins (the two Supreme Leaders) can reach every unit; their own unit is `group`.
- Everyone else sees only their unit's staff, department channels and direct chats.
- Unit assignment is done by a Supreme Leader on `/admin/users/`.

## 2. Roles

Roles are templates. A person's effective access is the role template plus
per-user overrides.

| Role | Level | Intent |
| --- | --- | --- |
| `super_admin` | 3 | Supreme Leader. Holds **every** permission, bypasses overrides. |
| `admin` | 2 | Business manager. Runs a unit day to day. |
| `staff` | 1 | Employee. Front-line work in one unit. |

`super_admin` cannot be restricted, and a Supreme Leader's permissions cannot
be edited. Only a Supreme Leader can assign the `super_admin` role.

## 3. Permission catalog

Overrides live in `user_permissions` (`allowed = 1` grants, `allowed = 0`
denies). The check is always `can(user, permission)`.

### Orders
| Permission | admin | staff |
| --- | --- | --- |
| `orders.view` | ✅ | ✅ |
| `orders.update_status` | ✅ | – |
| `orders.resend_receipt` | ✅ | – |
| `orders.refund` | – | – |

### Reports & analytics
| Permission | admin | staff |
| --- | --- | --- |
| `reports.view` | ✅ | ✅ |
| `reports.run` | ✅ | ✅ |
| `reports.settings` | ✅ | – |
| `reports.delete` | – | – |
| `analytics.report` | ✅ | – |

### Stock
| Permission | admin | staff |
| --- | --- | --- |
| `stock.view` | ✅ | ✅ |
| `stock.adjust` | ✅ | – |
| `stock.create` | ✅ | – |
| `stock.update` | ✅ | – |
| `stock.delete` | – | – |
| `stock.history` | ✅ | – |
| `stock.alerts_manage` | ✅ | – |

### Store products
| Permission | admin | staff |
| --- | --- | --- |
| `products.view` | ✅ | ✅ |
| `products.create` | ✅ | – |
| `products.update` | ✅ | – |
| `products.delete` | – | – |

### Fulfillment
| Permission | admin | staff |
| --- | --- | --- |
| `fulfillment.view` | ✅ | ✅ |
| `fulfillment.manage` | ✅ | – |

### Settings
| Permission | admin | staff |
| --- | --- | --- |
| `settings.manage` | ✅ | – |

### Discounts, returns & reviews
| Permission | admin | staff |
| --- | --- | --- |
| `discounts.view` | ✅ | ✅ |
| `discounts.manage` | ✅ | – |
| `returns.view` | ✅ | ✅ |
| `returns.manage` | ✅ | – |
| `reviews.moderate` | ✅ | – |

### Users & security
| Permission | admin | staff |
| --- | --- | --- |
| `users.view` | – | – |
| `users.create` | – | – |
| `users.update` | – | – |
| `users.delete` | – | – |
| `users.role` | – | – |
| `users.permissions` | – | – |
| `users.resend_otp` | – | – |
| `sessions.view` | – | – |
| `sessions.revoke` | – | – |
| `security.ip_allowlist` | – | – |

### Audit, chat, profile
| Permission | admin | staff |
| --- | --- | --- |
| `audit.view` | ✅ | – |
| `chat.use` | ✅ | ✅ |
| `chat.create_direct` | ✅ | ✅ |
| `chat.create_department` | ✅ | – |
| `chat.create_guidance` | – | – |
| `chat.reply_inquiry` | ✅ | – |
| `chat.calls_manage` | ✅ | – |
| `profile.edit` | ✅ | ✅ |
| `profile.photo_others` | – | – |

`super_admin` holds every row above regardless of the table.

## 4. Invariants (protected by the API)

- A Supreme Leader cannot be deleted, deactivated, demoted, or have their
  permissions or business unit edited.
- Nobody can change their own role, business unit or permissions.
- A delegated manager cannot grant a permission they do not hold, and cannot
  edit, delete or demote a user whose role is equal or higher, nor a user in
  another business unit.
- A delegated manager cannot create an account with a role equal or higher than
  their own (creating an `admin` would otherwise hand out permissions the
  creator does not hold).
- Changing a role is a separate capability (`users.role`) from editing a user
  (`users.update`); editing permissions needs `users.permissions`.
- Only a Supreme Leader can create/assign `super_admin`, move a user between
  business units, or send mail as another unit's mailbox.
- Order sub-resources (`/admin/orders/:ref/*`) are scoped to the caller's
  business unit, and an order can only be marked `refunded` through
  `POST /admin/orders/:ref/refund` (which calls Stripe and needs `orders.refund`).
- Permission changes, role changes and unit changes are written to `audit_logs`.
- Permissions are evaluated on every request, so changes apply immediately.

## 5. Team chat scoping

- Department channels belong to one unit and include that unit's active staff
  plus all Supreme Leaders.
- Management-guidance channels are group-wide (all active staff).
- Direct chats stay inside a unit for everyone except Supreme Leaders.
- New staff are enrolled automatically in their unit channels and guidance;
  moving unit leaves the old unit's department channels.
- Archiving is personal (`staff_thread_members.is_archived`), not thread-wide.

## 6. Implementation map

| Concern | Location |
| --- | --- |
| Permission keys and role defaults | `workers/api/src/worker.mjs` (`PERMISSION_KEYS`, `ROLE_PERMISSIONS`) |
| Effective permissions | `permissionsFor()`, `can()` in the Worker |
| Overrides storage | D1 `user_permissions` |
| Catalog/editor API | `GET /api/admin/permissions`, `PUT /api/admin/users/:id/permissions` |
| Unit and role fields | `admin_users.business`, `admin_users.role` |
| Chat scope | `staff_threads.business`, `staff_thread_members` |
| Website matrix | `packages/branding/src/index.ts` |
| UI labels and grouping | `apps/web/src/lib/permissions.ts` |
| Permission editor | `apps/web/src/app/admin/users/page.tsx` |

## 7. Operating guide

1. Create the person on `/admin/users/` with their unit and role.
2. Open **Permissions** to grant or revoke individual capabilities. Gold marks
   an override; **Reset to role default** clears them.
3. Ask them to log in – access is OTP-only, no password.
4. Deactivate rather than delete when someone leaves, so their audit history
   keeps their identity.
5. The Supreme Leaders manage the Zoho mailbox groups separately (see
   `email-architecture.md`); the website and Worker only enforce the app side.
